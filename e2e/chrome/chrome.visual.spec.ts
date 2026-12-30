import type { Locator, Page } from '@playwright/test';
import { expect, settle, snap, test } from '../support/harness';
import {
  NOT_FOUND, aboutLink, canHover, expectInitialNav, expectPillNav, expectPlaying, footer, homeLink,
  isNarrow, linksTrigger, menuLink, nav, player, scrollTo, scrollToBottom, tabTo,
} from './helpers';

// The dark 404 page is a plain black backdrop, close to the real pages and free of their motion.
test.use({ colorScheme: 'dark' });

async function open(page: Page, scrolled = false) {
  await page.goto(NOT_FOUND);
  await expectInitialNav(page);
  await settle(page);
  if (scrolled) {
    await scrollTo(page, 200);
    await expectPillNav(page);
  }
}

async function openMenu(page: Page) {
  if (await canHover(page)) await linksTrigger(page).hover();
  else await linksTrigger(page).click();
  await expect(menuLink(page, /gmail/i)).toBeVisible();
}

async function startMusic(page: Page): Promise<Locator> {
  const control = await player(page);
  await control.focus();
  await page.keyboard.press('Enter');
  await expectPlaying(page, true);
  await control.blur();
  return control;
}

const onlyDesktop = (name: string) => test.skip(name !== 'desktop', 'Covered once, on desktop');

test('404 page', async ({ page }) => {
  await open(page);
  await snap(page, 'not-found');
});

test('404 page in light color scheme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page);
  await snap(page, 'not-found-light');
});

test('navbar at rest', async ({ page }) => {
  await open(page);
  await snap(page, 'nav', nav(page));
  await snap(page, 'player', await player(page));
});

test('navbar after scrolling', async ({ page }) => {
  await open(page, true);
  await snap(page, 'nav-scrolled', nav(page));
  await snap(page, 'player-scrolled', await player(page));
});

test('audio player playing', async ({ page }) => {
  await open(page);
  await snap(page, 'player-playing', await startMusic(page));
  if (!isNarrow(page)) {
    await scrollTo(page, 200);
    await expectPillNav(page);
    await snap(page, 'player-scrolled-playing', await player(page));
  }
});

test('Links menu open', async ({ page }) => {
  await open(page);
  await openMenu(page);
  await snap(page, 'menu-open');
});

test('Links menu open after scrolling', async ({ page }) => {
  test.skip(isNarrow(page), 'Same as the unscrolled menu below 768px');
  await open(page, true);
  await openMenu(page);
  await snap(page, 'menu-open-scrolled');
});

test('hover states', async ({ page }) => {
  await open(page);
  test.skip(!(await canHover(page)), 'Needs a hover-capable pointer');
  await homeLink(page).hover();
  await snap(page, 'nav-hover-home', nav(page));
  await aboutLink(page).hover();
  await snap(page, 'nav-hover-about', nav(page));
  const control = await player(page);
  await control.hover();
  await snap(page, 'player-hover', control);
  await openMenu(page);
  const item = menuLink(page, /github/i);
  await item.hover();
  await snap(page, 'menu-hover-item', item);
});

test('hover states after scrolling', async ({ page }) => {
  test.skip(isNarrow(page), 'Same as the unscrolled states below 768px');
  await open(page, true);
  test.skip(!(await canHover(page)), 'Needs a hover-capable pointer');
  await homeLink(page).hover();
  await snap(page, 'nav-scrolled-hover-home', nav(page));
  await aboutLink(page).hover();
  await snap(page, 'nav-scrolled-hover-about', nav(page));
  const control = await player(page);
  await control.hover();
  await snap(page, 'player-scrolled-hover', control);
  await openMenu(page);
  const item = menuLink(page, /github/i);
  await item.hover();
  await snap(page, 'menu-scrolled-hover-item', item);
});

test('audio player pressed', async ({ page }, info) => {
  onlyDesktop(info.project.name);
  await open(page);
  const control = await player(page);
  await control.hover();
  await page.mouse.down();
  await snap(page, 'player-pressed', control);
  await page.mouse.up();
});

test('keyboard focus states', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'Covered on mobile and desktop');
  await open(page);
  await tabTo(page, homeLink(page));
  await snap(page, 'nav-focus-home', nav(page));
  if (!isNarrow(page)) {
    await tabTo(page, await player(page));
    await snap(page, 'nav-focus-player', nav(page));
  }
  await tabTo(page, aboutLink(page));
  await snap(page, 'nav-focus-about', nav(page));
  const item = menuLink(page, /linkedin/i);
  await tabTo(page, item);
  await snap(page, 'menu-focus-item', item);
});

test('footer', async ({ page }) => {
  await open(page);
  await scrollToBottom(page);
  await expectPillNav(page);
  await settle(page);
  await scrollToBottom(page);
  await snap(page, 'footer', footer(page));
  const link = footer(page).getByRole('link', { name: 'LinkedIn' });
  if (await canHover(page)) {
    await link.hover();
    await snap(page, 'footer-hover-link', link);
    await page.mouse.move(0, 0);
  }
  await link.focus();
  await page.keyboard.press('Tab');
  await snap(page, 'footer-focus-link', footer(page));
});

test('cursor glow follows the pointer', async ({ page }, info) => {
  onlyDesktop(info.project.name);
  await open(page);
  await page.mouse.move(400, 300);
  await snap(page, 'cursor-glow');
});

test('navbar between the standard widths', async ({ page }, info) => {
  onlyDesktop(info.project.name);
  await page.setViewportSize({ width: 700, height: 900 });
  await open(page);
  await snap(page, 'nav-700', nav(page));
  await snap(page, 'player-700', await player(page));
  await page.setViewportSize({ width: 768, height: 900 });
  await expectInitialNav(page);
  await snap(page, 'nav-768', nav(page));
});
