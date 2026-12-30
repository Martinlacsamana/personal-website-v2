import { advance, expect, snap, test, type Locator, type Page } from "../support/harness";
import {
  BOTTOM, aboutLink, expectInitialNav, expectPillNav, expectPlaying, footer, homeLink, isDesktop,
  isNarrow, linksTrigger, menuLink, nav, openSettled, player, scrollAndSettle, tabTo,
} from "./helpers";

const parkPointer = (page: Page) => page.mouse.move(0, 0);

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

test("404 page", async ({ page }) => {
  await openSettled(page);
  await snap(page, "not-found");
});

test("404 page in a light color scheme", async ({ page }) => {
  test.skip(page.viewportSize()!.width === 820, "Covered on mobile and desktop");
  await page.emulateMedia({ colorScheme: "light" });
  await openSettled(page);
  await snap(page, "not-found-light");
});

test("navbar, player, and Links menu at the top", async ({ page }) => {
  await openSettled(page);
  await snap(page, "nav", nav(page));

  await homeLink(page).hover();
  await snap(page, "nav-hover-home", nav(page));
  await aboutLink(page).hover();
  await snap(page, "nav-hover-about", nav(page));

  const control = await startMusic(page);
  await parkPointer(page);
  await snap(page, "player-playing", control);
  await control.hover();
  await snap(page, "player-hover", control);

  await openMenu(page);
  await menuLink(page, /github/i).hover();
  await snap(page, "menu-open");
});

test("navbar, player, and Links menu after scrolling", async ({ page }) => {
  await openSettled(page);
  await scrollAndSettle(page, 200);
  await expectPillNav(page);
  await snap(page, "nav-scrolled", nav(page));
  if (isNarrow(page)) return;

  await homeLink(page).hover();
  await snap(page, "nav-scrolled-hover-home", nav(page));
  await aboutLink(page).hover();
  await snap(page, "nav-scrolled-hover-about", nav(page));

  const control = await startMusic(page);
  await parkPointer(page);
  await snap(page, "player-scrolled-playing", control);
  await control.hover();
  await snap(page, "player-scrolled-hover", control);

  await openMenu(page);
  await menuLink(page, /github/i).hover();
  await snap(page, "menu-open-scrolled");
});

test("scrolled navbar over page content", async ({ page }) => {
  await openSettled(page, "/");
  await scrollAndSettle(page, 400);
  await expectPillNav(page);
  await snap(page, "nav-over-content", nav(page));
});

test("keyboard focus", async ({ page }) => {
  test.skip(page.viewportSize()!.width === 820, "Covered on mobile and desktop");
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
  await snap(page, "menu-focus");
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
  await snap(page, "cursor-glow");

  const control = await player(page);
  await control.hover();
  await page.mouse.down();
  await snap(page, "player-pressed", nav(page));
  await page.mouse.up();
});

test("navbar around the 768px breakpoint", async ({ page }) => {
  test.skip(!isDesktop(page), "Covered once, on desktop");
  await page.setViewportSize({ width: 700, height: 900 });
  await openSettled(page);
  await snap(page, "chrome-700");
  await page.setViewportSize({ width: 768, height: 900 });
  await advance(page, 600);
  await expectInitialNav(page);
  await snap(page, "nav-768", nav(page));
});
