import { advance, expect, settle, type Locator, type Page } from "../support/harness";

/** Unknown route. Its plain dark backdrop keeps chrome captures independent of page content. */
export const NOT_FOUND = "/this-page-does-not-exist";
export const PLAYER_NAME = /rich girl/i;
export const EMAIL = "mailto:martinlacsamana.dev@gmail.com";

export const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
export const footer = (page: Page) => page.getByRole("contentinfo");
export const homeLink = (page: Page) => nav(page).getByRole("link", { name: /^(martin|mar logo)$/i });
export const aboutLink = (page: Page) => nav(page).getByRole("link", { name: "About Me" });
export const linksTrigger = (page: Page) => nav(page).getByText("Links", { exact: true });
export const menuLink = (page: Page, name: RegExp) => nav(page).getByRole("link", { name });
export const players = (page: Page) => page.getByRole("button", { name: PLAYER_NAME });

export const homeHeading = (page: Page) => page.getByRole("heading", { level: 1, name: "Martin Lacsamana" });
export const aboutHeading = (page: Page) => page.getByRole("heading", { level: 1, name: /behind the computer/i });

/** Below 768px the navbar is always in its pill form. */
export const isNarrow = (page: Page) => page.viewportSize()!.width < 768;
export const isDesktop = (page: Page) => page.viewportSize()!.width >= 1440;

export async function expectWideNav(page: Page) {
  await expect(nav(page).getByRole("link", { name: "Martin", exact: true })).toBeVisible();
  await expect(nav(page).getByRole("button", { name: PLAYER_NAME })).toBeVisible();
}

export async function expectPillNav(page: Page) {
  await expect(nav(page).getByRole("link", { name: "Mar logo" })).toBeVisible();
  await expect(nav(page).getByRole("button", { name: PLAYER_NAME })).toBeHidden();
}

export const expectInitialNav = (page: Page) => (isNarrow(page) ? expectPillNav(page) : expectWideNav(page));

/** The audio control a visitor can currently press. */
export async function player(page: Page): Promise<Locator> {
  const all = players(page);
  let index = -1;
  await expect
    .poll(async () => {
      index = await all.evaluateAll((els) =>
        els.findIndex((el) => {
          const r = el.getBoundingClientRect();
          const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
          return !!hit && el.contains(hit);
        }),
      );
      return index;
    })
    .toBeGreaterThanOrEqual(0);
  return all.nth(index);
}

/** Playback state of the page's media element, which has no native controls. */
export const audio = (page: Page) =>
  page.evaluate(() => {
    const el = document.querySelector("audio")!;
    return { paused: el.paused, time: el.currentTime, duration: el.duration, src: el.currentSrc };
  });

export const expectPlaying = (page: Page, playing: boolean) =>
  expect.poll(async () => (await audio(page)).paused).toBe(!playing);

/** Jumps to `top` (clamped to the page) and returns the offset used. */
export const jumpTo = (page: Page, top: number) =>
  page.evaluate((y) => {
    const target = Math.min(y, document.documentElement.scrollHeight - innerHeight);
    window.scrollTo({ top: target, behavior: "instant" });
    return target;
  }, top);

export const BOTTOM = Number.MAX_SAFE_INTEGER;

/** Scrolls in live mode and lets the scroll handler run. */
export async function scrollTo(page: Page, top: number) {
  await jumpTo(page, top);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

/** Scrolls in frozen mode, lets transitions finish, and corrects the drift the navbar's resize causes. */
export async function scrollAndSettle(page: Page, top: number) {
  await jumpTo(page, top);
  await advance(page, 600);
  await jumpTo(page, top);
  await advance(page, 100);
}

/** Opens a page in frozen mode with everything settled. */
export async function openSettled(page: Page, path = NOT_FOUND) {
  await page.goto(path);
  await settle(page);
  await expectInitialNav(page);
}

/** Presses Tab until `target` has focus, without depending on the exact number of stops. */
export async function tabTo(page: Page, target: Locator, max = 20) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    if ((await target.count()) && (await target.evaluate((el) => el === document.activeElement))) return;
  }
  await expect(target).toBeFocused();
}

export async function expectNewTab(page: Page, open: () => Promise<void>, url: string) {
  const [popup] = await Promise.all([page.waitForEvent("popup"), open()]);
  await expect(popup).toHaveURL(url);
  await popup.close();
}
