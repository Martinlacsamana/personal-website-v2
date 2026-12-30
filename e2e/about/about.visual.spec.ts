import { advance, settle, snap, snapViewport, test, type Locator, type Page } from "../support/harness";
import {
  card,
  cards,
  center,
  childhoodPhoto,
  familyPhoto,
  hover,
  jumpAndSettle,
  loveHeading,
  scrollArrow,
  scrollToY,
} from "./helpers";

// The site theme follows the OS color scheme, so each page is captured in both.
test.use({ colorScheme: "dark" });

async function open(page: Page, name: string) {
  await page.goto(`/${name}`);
  await settle(page);
}

async function snapHover(page: Page, name: string, target: Locator, anchor = target, offset = 150) {
  await page.mouse.move(0, 0);
  await advance(page, 1000);
  await jumpAndSettle(page, anchor, offset);
  await hover(page, target);
  await snapViewport(page, name);
}

// One full-page capture per test, because the capture itself can remount parts of the navbar.
for (const name of ["for-sina", "background"]) {
  test(`${name} full page`, async ({ page }) => {
    await open(page, name);
    await snap(page, `${name}-dark`);
  });

  test.describe("light color scheme", () => {
    test.use({ colorScheme: "light" });
    test(`${name} full page`, async ({ page, viewport }) => {
      // The scheme only changes colors. Desktop covers both pages, and mobile covers
      // /background, where the page canvas shows beside the content.
      const width = viewport?.width ?? 0;
      test.skip(width < 1024 && !(name === "background" && width < 768), "Covered at another width");
      await open(page, name);
      await snap(page, `${name}-light`);
    });
  });
}

test("background interactive states", async ({ page, viewport }) => {
  await open(page, "background");

  // On phones the floating audio player overlaps the arrow until the page moves a little.
  await scrollToY(page, 150);
  await advance(page, 600);
  const arrow = await scrollArrow(page);
  await hover(page, arrow);
  await snapViewport(page, "background-arrow-hover");

  const { x, y } = await center(arrow);
  await page.mouse.click(x, y);
  await page.mouse.move(0, 0);
  await snapViewport(page, "background-after-arrow");

  const wide = (viewport?.width ?? 0) >= 768;
  for (let index = 0; index < cards.length; index++) {
    const name = `background-card-${index + 1}-hover`;
    const target = card(page, index);
    if (wide) await snapHover(page, name, target, loveHeading(page), 150);
    else await snapHover(page, name, target, target, 300);
  }
  await snapHover(page, "background-family-photo-hover", familyPhoto(page));
  await snapHover(page, "background-childhood-photo-hover", childhoodPhoto(page));
});
