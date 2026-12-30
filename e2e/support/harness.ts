import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { FROZEN_TIME, TOLERANCE } from "./constants";
import { stubExternalNetwork } from "./network";
import { installDriver, seedRandom, type HarnessWindow } from "./page-scripts";

export { expect };
export type { Locator, Page };

/**
 * frozen: timers, rAF and animations only move when the harness moves them.
 * live: the date is fixed but timers run in real time.
 */
export type ClockMode = "frozen" | "live";

const INITIAL_SETTLE_MS = 12000;
const RESETTLE_MS = 4000;
const SNAP_SETTLE_MS = 2000;

const modes = new WeakMap<Page, ClockMode>();

async function ready(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  await page.evaluate(async () => {
    const h = (window as HarnessWindow).__harness!;
    await h.loadImages();
    await h.frames(4);
  });
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  await page.evaluate(async () => {
    const h = (window as HarnessWindow).__harness!;
    await h.advance(0);
    await h.frames(4);
  });
}

export const test = base.extend<{ clockMode: ClockMode | "auto" }>({
  clockMode: ["auto", { option: true }],
  context: async ({ context }, use) => {
    await stubExternalNetwork(context);
    await use(context);
  },
  page: async ({ page, clockMode }, use, testInfo) => {
    const mode: ClockMode =
      clockMode === "auto" ? (/\.(visual|motion)\.spec\.ts$/.test(testInfo.file) ? "frozen" : "live") : clockMode;
    modes.set(page, mode);

    await page.clock.install({ time: FROZEN_TIME });
    if (mode === "frozen") await page.clock.pauseAt(FROZEN_TIME.getTime() + 1000);
    await page.addInitScript(seedRandom, 42);
    await page.addInitScript(installDriver, mode === "frozen");

    if (mode === "frozen") {
      const goto = page.goto.bind(page);
      page.goto = async (url, options) => {
        const response = await goto(url, options);
        await ready(page);
        await markTime(page);
        return response;
      };
    }
    await use(page);
  },
});

/** Moves the fake clock forward, letting timers and animations play out. */
export async function advance(page: Page, ms: number) {
  await page.evaluate((d) => (window as HarnessWindow).__harness!.advance(d), ms);
}

/** Sets the zero point that later snapAt() calls measure from. */
export async function markTime(page: Page) {
  await page.evaluate(async () => {
    const h = (window as HarnessWindow).__harness!;
    await h.frames(2);
    h.state.origin = h.now();
  });
}

/**
 * Waits for fonts, images and entrance animations. The first call on a page
 * also scrolls through it to trigger scroll reveals, then restores the scroll
 * position. Later calls only let time pass in place.
 */
export async function settle(page: Page) {
  const frozen = modes.get(page) === "frozen";
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  await page.evaluate(
    async ({ frozen, initial, again }) => {
      const h = (window as HarnessWindow).__harness!;
      const path = location.pathname;
      const first = h.state.settledPath !== path;
      await h.loadImages();
      if (first) {
        await h.advance(initial);
        await h.sweep();
        h.state.settledPath = path;
      }
      await h.advance(again);
      await h.loadImages();
      await h.freeze();
      if (frozen) h.state.origin = h.now();
    },
    { frozen, initial: INITIAL_SETTLE_MS, again: RESETTLE_MS },
  );
}

function fileName(name: string) {
  return `${name.replace(/\.(png|webp)$/, "")}.webp`;
}

const CAPTURE = { ...TOLERANCE, animations: "allow", caret: "hide", scale: "css" } as const;

async function prepareSnap(page: Page, target?: Locator) {
  const settled = await page.evaluate(
    () => (window as HarnessWindow).__harness!.state.settledPath === location.pathname,
  );
  if (!settled) await settle(page);
  if (target) await target.scrollIntoViewIfNeeded();
  await page.evaluate(async (ms) => {
    const h = (window as HarnessWindow).__harness!;
    await h.frames(3);
    await h.advance(ms);
    await h.loadImages();
    await h.freeze();
    h.state.origin = h.now();
  }, SNAP_SETTLE_MS);

}

async function captureSettled(page: Page, name: string, target: Locator | undefined, fullPage: boolean) {
  await prepareSnap(page, target);
  // A capture can itself trigger transitions. Settled captures show end states only.
  const style = await page.addStyleTag({ content: "*, *::before, *::after { transition: none !important; }" });
  try {
    if (target) await expect(target).toHaveScreenshot(fileName(name), CAPTURE);
    else await expect(page).toHaveScreenshot(fileName(name), { ...CAPTURE, fullPage });
  } finally {
    await style.evaluate((el) => (el as Element).remove()).catch(() => {});
  }
}

/** Compares the settled page (full page) or one element with the baseline. */
export async function snap(page: Page, name: string, target?: Locator) {
  await captureSettled(page, name, target, true);
}

/** Compares the settled viewport with the baseline. Use this for hover states and fixed elements. */
export async function snapViewport(page: Page, name: string) {
  await captureSettled(page, name, undefined, false);
}

/**
 * Captures the viewport (or one element) `ms` milliseconds after the time
 * origin: page load, the end of the last settle()/snap(), or markTime().
 * Calls sharing an origin must use increasing values of ms.
 */
export async function snapAt(page: Page, name: string, ms: number, target?: Locator) {
  if (modes.get(page) !== "frozen") {
    throw new Error("snapAt() needs a frozen clock: use a *.motion.spec.ts file or test.use({ clockMode: 'frozen' }).");
  }
  const elapsed = await page.evaluate(async (ms) => {
    const h = (window as HarnessWindow).__harness!;
    await h.frames(3);
    const elapsed = h.now() - h.state.origin;
    if (ms >= elapsed) await h.advance(ms - elapsed);
    return elapsed;
  }, ms);
  if (ms < elapsed) {
    throw new Error(`snapAt(${name}, ${ms}): already ${elapsed}ms past the origin. Call markTime(page) first.`);
  }
  if (target) await expect(target).toHaveScreenshot(fileName(name), CAPTURE);
  else await expect(page).toHaveScreenshot(fileName(name), CAPTURE);
}
