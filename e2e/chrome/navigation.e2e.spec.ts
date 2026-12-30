import { expect, test } from "../support/harness";
import {
  NOT_FOUND, aboutHeading, aboutLink, audio, expectInitialNav, expectPillNav, expectPlaying,
  footer, homeHeading, homeLink, nav, player, scrollTo, tabTo,
} from "./helpers";

const TITLE = "Martin Lacsamana | Software Engineer";
const DESCRIPTION = "AWS Certified Developer. Expert Google Searcher.";

test("moves between home and about with the navbar and browser history", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(TITLE);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", DESCRIPTION);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", TITLE);
  await expect(homeHeading(page)).toBeVisible();
  await expectInitialNav(page);

  await aboutLink(page).click();
  await expect(page).toHaveURL("/background");
  await expect(aboutHeading(page)).toBeVisible();
  await expect(page).toHaveTitle(TITLE);
  await expect(footer(page)).toBeAttached();

  await homeLink(page).click();
  await expect(page).toHaveURL("/");
  await expect(homeHeading(page)).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL("/background");
  await expect(aboutHeading(page)).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL("/");
  await expect(homeHeading(page)).toBeVisible();
});

test("navigates from the scrolled navbar and keeps the music playing", async ({ page }) => {
  await page.goto("/background");
  await expectInitialNav(page);
  await scrollTo(page, 600);
  await expectPillNav(page);
  await (await player(page)).click();
  await expectPlaying(page, true);
  await expect.poll(async () => (await audio(page)).time).toBeGreaterThan(0.2);

  await homeLink(page).click();
  await expect(page).toHaveURL("/");
  await expect(homeHeading(page)).toBeInViewport();
  await expectInitialNav(page);
  const state = await audio(page);
  expect(state.paused).toBe(false);
  expect(state.time).toBeGreaterThan(0.2);

  await (await player(page)).click();
  await expectPlaying(page, false);
});

test("leaves /for-sina with the keyboard", async ({ page }) => {
  await page.goto("/for-sina");
  await expectInitialNav(page);
  await expect(footer(page)).toBeAttached();
  await tabTo(page, aboutLink(page));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/background");
  await expect(aboutHeading(page)).toBeVisible();
});

test("unknown routes show a 404 inside the site frame", async ({ page }) => {
  const response = await page.goto(NOT_FOUND);
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "This page could not be found." })).toBeVisible();
  await expect(nav(page)).toBeVisible();
  await expect(footer(page)).toBeAttached();
  await expectInitialNav(page);

  await aboutLink(page).click();
  await expect(page).toHaveURL("/background");
  await expect(aboutHeading(page)).toBeVisible();

  await page.goBack();
  await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  await homeLink(page).click();
  await expect(page).toHaveURL("/");
  await expect(homeHeading(page)).toBeVisible();
});
