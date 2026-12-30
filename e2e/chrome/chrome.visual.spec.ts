import { advance, expect, markTime, snap, snapAt, test, type Locator, type Page } from "../support/harness";
import {
  BOTTOM, aboutLink, expectInitialNav, expectPillNav, expectPlaying, footer, homeLink, isDesktop,
  isNarrow, linksTrigger, menuLink, nav, openSettled, player, scrollAndSettle, tabTo,
} from "./helpers";

// The navbar and menu take their hover and focus colors from the OS color scheme.
test.use({ colorScheme: "dark" });

const parkPointer = (page: Page) => page.mouse.move(0, 0);
const skipTablet = (page: Page) =>
  test.skip(!isNarrow(page) && !isDesktop(page), "Covered on mobile and desktop");

/** Captures the settled viewport. A full-page capture can drop hover and shifts fixed elements. */
async function snapViewport(page: Page, name: string) {
  await markTime(page);
  await snapAt(page, name, 2000);
}

async function openMenu(page: Page) {
  await linksTrigger(page).hover();
  await advance(page, 300);
  await expect(menuLink(page, /gmail/i)).toBeVisible();
}

/** Starts playback without moving the pointer or leaving focus behind. */
async function startMusic(page: Page): Promise<Locator> {
  const control = await player(page);
  await control.focus();
  await page.keyboard.press("Enter");
  await expectPlaying(page, true);
  await control.blur();
  return control;
}

async function captureStates(page: Page, suffix: string) {
  await snap(page, `nav${suffix}`, nav(page));

  await homeLink(page).hover();
  await snap(page, `nav${suffix}-hover-home`, nav(page));
  await aboutLink(page).hover();
  await snap(page, `nav${suffix}-hover-about`, nav(page));

  const control = await startMusic(page);
  await parkPointer(page);
  await snap(page, `player${suffix}-playing`, control);
  await control.hover();
  await snap(page, `player${suffix}-hover`, control);

  await openMenu(page);
  await menuLink(page, /github/i).hover();
  await snapViewport(page, `menu${suffix}-open`);
}

test("404 page", async ({ page }) => {
  await openSettled(page);
  await snap(page, "not-found");
});

test("navbar, player, and Links menu at the top", async ({ page }) => {
  await openSettled(page);
  await captureStates(page, "");
});

test("navbar, player, and Links menu after scrolling", async ({ page }) => {
  await openSettled(page);
  await scrollAndSettle(page, 200);
  await expectPillNav(page);
  if (isNarrow(page)) await snap(page, "nav-scrolled", nav(page));
  else await captureStates(page, "-scrolled");
});

test("scrolled navbar over page content", async ({ page }) => {
  await openSettled(page, "/");
  await scrollAndSettle(page, 400);
  await expectPillNav(page);
  await snap(page, "nav-over-content", nav(page));
});

test("keyboard focus", async ({ page }) => {
  skipTablet(page);
  await openSettled(page);
  await tabTo(page, homeLink(page));
  await snap(page, "nav-focus-home", nav(page));
  if (!isNarrow(page)) {
    await tabTo(page, await player(page));
    await snap(page, "nav-focus-player", nav(page));
  }
  await tabTo(page, aboutLink(page));
  await snap(page, "nav-focus-about", nav(page));
  await tabTo(page, menuLink(page, /linkedin/i));
  await snapViewport(page, "menu-focus");
});

test("footer", async ({ page }) => {
  await openSettled(page);
  await scrollAndSettle(page, BOTTOM);
  await expectPillNav(page);
  await snap(page, "footer", footer(page));

  const linkedin = footer(page).getByRole("link", { name: "LinkedIn" });
  await linkedin.hover();
  await snap(page, "footer-hover-link", linkedin);

  if (isDesktop(page)) {
    await parkPointer(page);
    await linkedin.focus();
    await page.keyboard.press("Tab");
    await expect(footer(page).getByRole("link", { name: "Gmail" })).toBeFocused();
    await snap(page, "footer-focus-link", footer(page));
  }
});

test("cursor glow and pressed player", async ({ page }) => {
  test.skip(!isDesktop(page), "Covered once, on desktop");
  await openSettled(page);
  await page.mouse.move(400, 300);
  await snapViewport(page, "cursor-glow");

  await (await player(page)).hover();
  await page.mouse.down();
  await snap(page, "player-pressed", nav(page));
  await page.mouse.up();
});

test("navbar around the 768px breakpoint", async ({ page }) => {
  test.skip(!isDesktop(page), "Covered once, on desktop");
  await page.setViewportSize({ width: 700, height: 900 });
  await openSettled(page);
  await snapViewport(page, "chrome-700");
  await page.setViewportSize({ width: 768, height: 900 });
  await advance(page, 600);
  await expectInitialNav(page);
  await snap(page, "nav-768", nav(page));
});

test.describe("light color scheme", () => {
  test.use({ colorScheme: "light" });

  test("404 page", async ({ page }) => {
    skipTablet(page);
    await openSettled(page);
    await snap(page, "not-found-light");
  });

  test("navbar and Links menu", async ({ page }) => {
    skipTablet(page);
    // A real page keeps the black backdrop these states normally sit on.
    await openSettled(page, "/for-sina");
    await homeLink(page).hover();
    await snap(page, "nav-hover-home-light", nav(page));
    await parkPointer(page);
    await tabTo(page, aboutLink(page));
    await snap(page, "nav-focus-about-light", nav(page));
    await tabTo(page, menuLink(page, /linkedin/i));
    const menu = nav(page)
      .getByRole("list")
      .filter({ has: page.getByRole("link", { name: /gmail/i }) })
      .last();
    await snap(page, "menu-focus-light", menu);
  });
});
