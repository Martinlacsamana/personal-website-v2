import { expect, test } from "../support/harness";
import {
  EMAIL, NOT_FOUND, aboutLink, expectInitialNav, expectNewTab, expectPillNav, expectWideNav, homeLink,
  isDesktop, isNarrow, linksTrigger, menuLink, nav, player, scrollTo, tabTo,
} from "./helpers";

const LINKEDIN = "https://www.linkedin.com/in/martin-lacsamana/";
const GITHUB = "https://github.com/Martinlacsamana";

test.beforeEach(async ({ page }) => {
  await page.goto(NOT_FOUND);
  await expectInitialNav(page);
});

test("navbar stays pinned and the player floats while scrolled", async ({ page }) => {
  await scrollTo(page, 300);
  await expectPillNav(page);
  await expect(aboutLink(page)).toBeInViewport();
  await expect(homeLink(page)).toBeInViewport();
  expect((await nav(page).boundingBox())!.y).toBeLessThan(20);

  const { width, height } = page.viewportSize()!;
  const control = await player(page);
  await expect
    .poll(async () => {
      const box = (await control.boundingBox())!;
      const atBottom = box.y + box.height > height - 60;
      const placed = width < 640 ? Math.abs(box.x + box.width / 2 - width / 2) < 2 : box.x + box.width > width - 60;
      return atBottom && placed;
    })
    .toBe(true);
});

test("navbar switches between wide and pill with scroll hysteresis", async ({ page }) => {
  test.skip(isNarrow(page), "The navbar is always a pill below 768px");
  await scrollTo(page, 30);
  await expectWideNav(page);
  await scrollTo(page, 60);
  await expectPillNav(page);
  await scrollTo(page, 32);
  await expectPillNav(page);
  await scrollTo(page, 10);
  await expectWideNav(page);
});

test("navbar adapts when the window is resized", async ({ page }) => {
  test.skip(!isDesktop(page), "Covered once, on desktop");
  await page.setViewportSize({ width: 700, height: 900 });
  await expectPillNav(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expectWideNav(page);
});

test("Links menu opens on click, lists destinations, and closes", async ({ page }) => {
  const github = menuLink(page, /github/i);
  await expect(github).toBeHidden();

  await linksTrigger(page).click();
  await expect(menuLink(page, /linkedin/i)).toHaveAttribute("href", LINKEDIN);
  await expect(github).toHaveAttribute("href", GITHUB);
  await expect(menuLink(page, /gmail/i)).toHaveAttribute("href", EMAIL);
  await expect(github).toBeInViewport({ ratio: 1 });

  await page.mouse.click(10, 400);
  await expect(github).toBeHidden();

  await scrollTo(page, 200);
  await expectPillNav(page);
  await linksTrigger(page).click();
  await expectNewTab(page, () => github.click(), GITHUB);
  await expect(page).toHaveURL(NOT_FOUND);
});

test("Links menu opens on hover and closes when the pointer leaves", async ({ page }) => {
  await linksTrigger(page).hover();
  await expect(menuLink(page, /linkedin/i)).toBeVisible();
  await menuLink(page, /gmail/i).hover();
  await expect(menuLink(page, /gmail/i)).toBeVisible();
  await page.mouse.move(10, 400);
  await expect(menuLink(page, /linkedin/i)).toBeHidden();
});

test("Links menu is reachable by keyboard", async ({ page }) => {
  const linkedin = menuLink(page, /linkedin/i);
  await tabTo(page, linkedin);
  await expect(linkedin).toBeVisible();
  await expectNewTab(page, () => page.keyboard.press("Enter"), LINKEDIN);
});
