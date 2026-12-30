import { advance, expect, markTime, snapAt, type Locator, type Page } from "../support/harness";

export const hero = (page: Page) =>
  page.getByRole("heading", { level: 1, name: /Behind the Computer\s*who am I\?/ });

export const intro = (page: Page) =>
  page.getByRole("heading", { name: /I am authentically myself/ });

export const loveHeading = (page: Page) =>
  page.getByRole("heading", { name: "I lead with love." });

export const rootsHeading = (page: Page) =>
  page.getByRole("heading", { name: /It stems from my roots/ });

export const cards = [
  { emoji: "✨", text: "Complimenting a dope earring that my barista is wearing." },
  { emoji: "🎁", text: "Buying a matching smiski for my coworker" },
  { emoji: "🚪", text: "Offering to hold the door for a person" },
];

export const card = (page: Page, index: number) => page.getByText(cards[index].text);

export const familyPhoto = (page: Page) => page.getByRole("img", { name: "Family journey" });

export const childhoodPhoto = (page: Page) =>
  page.getByRole("img", { name: "Watching my brothers" });

export const quote = (page: Page) => page.getByText(/My mission became clear/);

/**
 * The hero's down arrow has no role or accessible name today. Find the one
 * clickable control between the hero heading and the intro, whether it is a
 * button, a link, or an element with a pointer cursor.
 */
export async function scrollArrow(page: Page): Promise<Locator> {
  const next = await intro(page).elementHandle();
  await hero(page).evaluate((heading, next) => {
    if (!next) return;
    const top = heading.getBoundingClientRect().bottom;
    const bottom = next.getBoundingClientRect().top;
    const isFloating = (el: Element) => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        if (["fixed", "sticky"].includes(getComputedStyle(node).position)) return true;
      }
      return false;
    };
    const arrow = Array.from(document.body.querySelectorAll("*")).find((el) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || rect.top < top || rect.bottom > bottom) return false;
      const clickable =
        el.matches('a, button, [role="button"]') || getComputedStyle(el).cursor === "pointer";
      // Floating site chrome, such as the audio player, can overlap the hero.
      return clickable && !isFloating(el);
    });
    arrow?.setAttribute("data-e2e-scroll-arrow", "");
  }, next);
  const arrow = page.locator("[data-e2e-scroll-arrow]");
  await expect(arrow, "down arrow below the hero heading").toBeVisible();
  return arrow;
}

/** Opacity as the user sees it, including faded ancestors. */
export function visibleOpacity(target: Locator): Promise<number> {
  return target.evaluate((el) => {
    let opacity = 1;
    for (let node: Element | null = el; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });
}

export async function scrollToY(page: Page, top: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), top);
}

/** Jumps so the target sits `offset` px below the top of the viewport. */
export async function jumpTo(target: Locator, offset = 200) {
  await target.evaluate((el, offset) => {
    const top = Math.round(window.scrollY + el.getBoundingClientRect().top - offset);
    window.scrollTo({ top, behavior: "instant" });
  }, offset);
}

/** Frozen mode: jumps and waits out the navbar's resize, which shifts the layout. */
export async function jumpAndSettle(page: Page, target: Locator, offset: number) {
  await jumpTo(target, offset);
  await advance(page, 600);
  await jumpTo(target, offset);
  await advance(page, 100);
}

/**
 * Prepares frozen-mode captures. Call before page.goto().
 * - The fake clock starts a few ms off its 16ms frame grid, which shifts
 *   mid-animation frames between runs, so frames run on a fixed 16ms timer.
 * - Scroll anchoring moves the page unpredictably when the navbar resizes.
 */
export async function steadyFrames(page: Page) {
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 16);
    window.cancelAnimationFrame = (id) => window.clearTimeout(id);
    document.addEventListener(
      "readystatechange",
      () => {
        document.documentElement.style.overflowAnchor = "none";
      },
      { once: true },
    );
  });
}

/**
 * Captures the viewport at each of the given times, counted from now.
 * Each capture follows a forced repaint, because Chromium otherwise
 * rasterizes text that is mid-transform differently between runs.
 */
export async function frames(page: Page, name: string, times: number[]) {
  await markTime(page);
  let elapsed = 0;
  for (const ms of times) {
    await advance(page, ms - elapsed);
    elapsed = ms;
    for (const visibility of ["hidden", ""]) {
      await page.evaluate((value) => {
        document.body.style.visibility = value;
      }, visibility);
      if (visibility) await page.screenshot({ clip: { x: 0, y: 0, width: 1, height: 1 } });
    }
    await snapAt(page, `${name}-${ms}`, ms);
  }
}

export async function expectRevealed(target: Locator) {
  await jumpTo(target);
  await expect(target).toBeInViewport();
  await expect.poll(() => visibleOpacity(target)).toBe(1);
}

export async function box(target: Locator) {
  const rect = await target.boundingBox();
  if (!rect) throw new Error("Element has no layout box");
  return rect;
}

/** Center of the target. The arrow bounces, so pointer moves use coordinates. */
export async function center(target: Locator) {
  const rect = await box(target);
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

export async function hover(page: Page, target: Locator) {
  const { x, y } = await center(target);
  await page.mouse.move(x, y);
}

/** Waits until smooth scrolling has stopped. */
export async function waitForScrollEnd(page: Page) {
  let last = -1;
  await expect
    .poll(
      async () => {
        const now = await page.evaluate(() => window.scrollY);
        const stopped = now === last;
        last = now;
        return stopped;
      },
      { intervals: [250] },
    )
    .toBe(true);
}

/** Captures the viewport once transitions have finished. */
export async function snapViewport(page: Page, name: string) {
  await markTime(page);
  await snapAt(page, name, 2000);
}
