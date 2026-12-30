import { advance, settle, snap, test, type Locator, type Page } from "../support/harness";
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
  snapViewport,
  steadyFrames,
} from "./helpers";

// daisyUI follows the OS color scheme, so each page is captured in both.
test.use({ colorScheme: "dark" });

async function snapBothSchemes(page: Page, name: string) {
  await steadyFrames(page);
  await page.goto(`/${name}`);
  await settle(page);
  await snap(page, `${name}-dark`);
  // The scheme only changes colors, so one width covers the light variant.
  if ((page.viewportSize()?.width ?? 0) < 1024) return;
  await page.emulateMedia({ colorScheme: "light" });
  await snap(page, `${name}-light`);
  await page.emulateMedia({ colorScheme: "dark" });
}

async function snapHover(page: Page, name: string, target: Locator, anchor = target, offset = 150) {
  await page.mouse.move(0, 0);
  await advance(page, 1000);
  await jumpAndSettle(page, anchor, offset);
  await hover(page, target);
  await snapViewport(page, name);
}

test("for-sina full page", async ({ page }) => {
  await snapBothSchemes(page, "for-sina");
});

test("background full page and interactive states", async ({ page, viewport }) => {
  await snapBothSchemes(page, "background");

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
