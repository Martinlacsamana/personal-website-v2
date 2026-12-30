import { expect, test } from '../support/harness';
import {
  EMAIL, NOT_FOUND, aboutLink, canHover, expectInitialNav, expectPillNav, expectWideNav, homeLink,
  isNarrow, linksTrigger, menuLink, nav, nextFrames, openInNewTab, player, scrollTo, stubExternal, tabTo,
} from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto(NOT_FOUND);
  await expectInitialNav(page);
});

test('navbar stays pinned to the top while scrolling', async ({ page }) => {
  await scrollTo(page, 300);
  await expectPillNav(page);
  await expect(aboutLink(page)).toBeInViewport();
  await expect(homeLink(page)).toBeInViewport();
  expect((await nav(page).boundingBox())!.y).toBeLessThan(20);

  const box = (await (await player(page)).boundingBox())!;
  const { width, height } = page.viewportSize()!;
  expect(box.y + box.height).toBeGreaterThan(height - 60);
  const center = box.x + box.width / 2;
  if (width < 640) expect(Math.abs(center - width / 2)).toBeLessThan(2);
  else expect(box.x + box.width).toBeGreaterThan(width - 60);
});

test('navbar switches between wide and pill with scroll hysteresis', async ({ page }) => {
  test.skip(isNarrow(page), 'The navbar is always a pill below 768px');
  await scrollTo(page, 30);
  await expectWideNav(page);
  await scrollTo(page, 60);
  await expectPillNav(page);
  await scrollTo(page, 30);
  await nextFrames(page);
  await expectPillNav(page);
  await scrollTo(page, 10);
  await expectWideNav(page);
});

test('navbar adapts when the window is resized', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Covered once, on desktop');
  await page.setViewportSize({ width: 700, height: 900 });
  await expectPillNav(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expectWideNav(page);
});

test('Links menu opens, lists destinations, and closes', async ({ page }) => {
  await stubExternal(page);
  const github = menuLink(page, /github/i);
  await expect(github).toBeHidden();

  await linksTrigger(page).click();
  await expect(menuLink(page, /linkedin/i)).toHaveAttribute('href', 'https://www.linkedin.com/in/martin-lacsamana/');
  await expect(github).toHaveAttribute('href', 'https://github.com/Martinlacsamana');
  await expect(menuLink(page, /gmail/i)).toHaveAttribute('href', EMAIL);
  await expect(github).toBeInViewport({ ratio: 1 });

  await page.mouse.click(10, 400);
  await expect(github).toBeHidden();

  await scrollTo(page, 200);
  await expectPillNav(page);
  await linksTrigger(page).click();
  expect(await openInNewTab(page, github)).toBe('https://github.com/Martinlacsamana');
  await expect(page).toHaveURL(NOT_FOUND);
});

test('Links menu opens on hover and closes when the pointer leaves', async ({ page }) => {
  test.skip(!(await canHover(page)), 'Needs a hover-capable pointer');
  await linksTrigger(page).hover();
  await expect(menuLink(page, /linkedin/i)).toBeVisible();
  await menuLink(page, /gmail/i).hover();
  await expect(menuLink(page, /gmail/i)).toBeVisible();
  await page.mouse.move(10, 400);
  await expect(menuLink(page, /linkedin/i)).toBeHidden();
});

test('Links menu is reachable by keyboard', async ({ page }) => {
  await stubExternal(page);
  const linkedin = menuLink(page, /linkedin/i);
  await tabTo(page, linkedin);
  await expect(linkedin).toBeVisible();
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.keyboard.press('Enter')]);
  await expect(popup).toHaveURL('https://www.linkedin.com/in/martin-lacsamana/');
  await popup.close();
});
