import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/harness';

export const NOT_FOUND = '/this-page-does-not-exist';
export const HOME_NAME = /^(martin|mar logo)$/i;
export const PLAYER_NAME = /rich girl/i;
export const EMAIL = 'mailto:martinlacsamana.dev@gmail.com';

export const nav = (page: Page) => page.getByRole('navigation', { name: 'Main' });
export const footer = (page: Page) => page.getByRole('contentinfo');
export const homeLink = (page: Page) => nav(page).getByRole('link', { name: HOME_NAME });
export const aboutLink = (page: Page) => nav(page).getByRole('link', { name: 'About Me' });
export const linksTrigger = (page: Page) => nav(page).getByText('Links', { exact: true });
export const menuLink = (page: Page, name: RegExp) => nav(page).getByRole('link', { name });

export const homeHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'Martin Lacsamana' });
export const aboutHeading = (page: Page) => page.getByRole('heading', { level: 1, name: /behind the computer/i });

export const isNarrow = (page: Page) => page.viewportSize()!.width < 768;

export const canHover = (page: Page) => page.evaluate(() => matchMedia('(hover: hover)').matches);

/** The audio control a visitor can currently see and press. */
export async function player(page: Page): Promise<Locator> {
  const all = page.getByRole('button', { name: PLAYER_NAME });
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
    const el = document.querySelector('audio')!;
    return { paused: el.paused, time: el.currentTime, duration: el.duration, src: el.currentSrc };
  });

export const expectPlaying = (page: Page, playing: boolean) =>
  expect.poll(async () => (await audio(page)).paused).toBe(!playing);

/** Jumps to `top`, reapplying it because the navbar's height change nudges the scroll offset. */
export async function scrollTo(page: Page, top: number) {
  await expect
    .poll(async () => {
      const target = await page.evaluate((y) => {
        window.scrollTo({ top: y, behavior: 'instant' });
        return Math.min(y, document.documentElement.scrollHeight - innerHeight);
      }, top);
      await nextFrames(page);
      return Math.abs((await page.evaluate(() => window.scrollY)) - target);
    })
    .toBeLessThan(1);
}

export const scrollToBottom = async (page: Page) =>
  scrollTo(page, await page.evaluate(() => document.documentElement.scrollHeight));

export const nextFrames = (page: Page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

export async function expectWideNav(page: Page) {
  await expect(nav(page).getByRole('link', { name: 'Martin', exact: true })).toBeVisible();
  await expect(nav(page).getByRole('button', { name: PLAYER_NAME })).toBeVisible();
}

export async function expectPillNav(page: Page) {
  await expect(nav(page).getByRole('link', { name: 'Mar logo' })).toBeVisible();
  await expect(nav(page).getByRole('button', { name: PLAYER_NAME })).toBeHidden();
}

export const expectInitialNav = (page: Page) => (isNarrow(page) ? expectPillNav(page) : expectWideNav(page));

/** Presses Tab until `target` has focus, without depending on the exact number of stops. */
export async function tabTo(page: Page, target: Locator, max = 20) {
  for (let i = 0; i < max; i++) {
    await page.keyboard.press('Tab');
    if ((await target.count()) && (await target.evaluate((el) => el === document.activeElement))) return;
  }
  await expect(target).toBeFocused();
}

/** Serves a stub for outbound sites so tests never leave the app. */
export async function stubExternal(page: Page) {
  await page.context().route(/^https:\/\/(www\.)?(linkedin|github)\.com\//, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>external</title>' }),
  );
}

export async function openInNewTab(page: Page, link: Locator) {
  const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  await popup.waitForLoadState();
  const url = popup.url();
  await popup.close();
  return url;
}
