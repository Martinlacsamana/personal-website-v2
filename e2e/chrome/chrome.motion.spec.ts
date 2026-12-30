import type { Locator, Page } from '@playwright/test';
import { expect, settle, snapAt, test } from '../support/harness';
import {
  NOT_FOUND, PLAYER_NAME, canHover, expectInitialNav, expectPillNav, expectWideNav, footer, isNarrow,
  linksTrigger, menuLink, nav, player, scrollTo, scrollToBottom,
} from './helpers';

test.use({ colorScheme: 'dark' });

async function open(page: Page) {
  await page.goto(NOT_FOUND);
  await expectInitialNav(page);
  await settle(page);
}

async function frames(page: Page, name: string, times: number[], target?: Locator) {
  for (const ms of times) await snapAt(page, `${name}-${ms}ms`, ms, target);
}

const jump = (page: Page, top: number) => page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);

test('navbar collapses into the pill', async ({ page }) => {
  test.skip(isNarrow(page), 'The navbar is always a pill below 768px');
  await open(page);
  await jump(page, 200);
  await expectPillNav(page);
  await frames(page, 'nav-collapse', [50, 150, 300], nav(page));
});

test('navbar expands back to the wide bar', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Covered once, on desktop');
  await open(page);
  await scrollTo(page, 200);
  await expectPillNav(page);
  await settle(page);
  await jump(page, 0);
  await expectWideNav(page);
  await frames(page, 'nav-expand', [50, 150], nav(page));
});

test('floating player slides in', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Covered once, on desktop');
  await open(page);
  await jump(page, 200);
  await expectPillNav(page);
  await frames(page, 'player-enter', [100, 250, 500], page.getByRole('button', { name: PLAYER_NAME }));
});

test('Links menu opens', async ({ page }, info) => {
  test.skip(info.project.name === 'tablet', 'Covered on mobile and desktop');
  await open(page);
  if (await canHover(page)) await linksTrigger(page).hover();
  else await linksTrigger(page).click();
  await expect(menuLink(page, /gmail/i)).toBeAttached();
  await frames(page, 'menu-open', [50, 100, 200], nav(page).getByRole('list').filter({ has: page.getByRole('link', { name: /gmail/i }) }).last());
});

test('audio player hover', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Covered once, on desktop');
  await open(page);
  const control = await player(page);
  await control.hover();
  await frames(page, 'player-hover', [60, 200], control);
});

test('footer icon hover', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Covered once, on desktop');
  await open(page);
  await scrollToBottom(page);
  await settle(page);
  const link = footer(page).getByRole('link', { name: 'LinkedIn' });
  await link.hover();
  await frames(page, 'footer-hover', [100, 300], link);
});
