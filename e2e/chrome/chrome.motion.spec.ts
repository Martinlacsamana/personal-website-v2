import { advance, markTime, snapAt, test, type Locator, type Page } from "../support/harness";
import {
  BOTTOM, expectPillNav, expectWideNav, footer, isDesktop, isNarrow, jumpTo, linksTrigger,
  openSettled, player, scrollAndSettle,
} from "./helpers";

async function frames(page: Page, name: string, times: number[], target?: Locator) {
  for (const ms of times) await snapAt(page, `${name}-${ms}`, ms, target);
}

/** Moves the pointer in one step, so no intermediate hover state starts early. */
async function pointAt(page: Page, target: Locator) {
  const box = (await target.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
}

test("navbar collapses and the player slides in", async ({ page }) => {
  test.skip(isNarrow(page), "The navbar is always a pill below 768px");
  await openSettled(page);
  await markTime(page);
  await jumpTo(page, 200);
  await expectPillNav(page);
  await frames(page, "collapse", isDesktop(page) ? [50, 150, 500] : [100]);
});

test("navbar expands back", async ({ page }) => {
  test.skip(!isDesktop(page), "Covered once, on desktop");
  await openSettled(page);
  await scrollAndSettle(page, 200);
  await expectPillNav(page);
  await markTime(page);
  await jumpTo(page, 0);
  await expectWideNav(page);
  await frames(page, "expand", [50, 150]);
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("navbar collapses at once", async ({ page }) => {
    test.skip(!isDesktop(page), "Covered once, on desktop");
    await openSettled(page);
    await markTime(page);
    await jumpTo(page, 200);
    await expectPillNav(page);
    await frames(page, "collapse-reduced-motion", [50]);
  });
});

test("Links menu opens", async ({ page }) => {
  test.skip(!isDesktop(page) && !isNarrow(page), "Covered on mobile and desktop");
  await openSettled(page);
  await markTime(page);
  await pointAt(page, linksTrigger(page));
  await frames(page, "menu-opening", isDesktop(page) ? [50, 100] : [50]);
});

test("hover transitions", async ({ page }) => {
  test.skip(!isDesktop(page), "Covered once, on desktop");
  await openSettled(page);
  const control = await player(page);
  await markTime(page);
  await pointAt(page, control);
  await frames(page, "player-hovering", [60], control);

  await page.mouse.move(0, 0);
  await scrollAndSettle(page, BOTTOM);
  await advance(page, 1000);
  const link = footer(page).getByRole("link", { name: "LinkedIn" });
  await markTime(page);
  await pointAt(page, link);
  await frames(page, "footer-hovering", [80], link);
});

test("cursor glow follows the pointer", async ({ page }) => {
  test.skip(!isDesktop(page), "Covered once, on desktop");
  await openSettled(page);
  await page.mouse.move(300, 300);
  await advance(page, 1500);
  await markTime(page);
  await page.mouse.move(900, 500);
  await frames(page, "glow-follow", [50, 600]);
});
