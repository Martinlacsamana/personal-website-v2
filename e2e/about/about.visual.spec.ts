import { settle, snap, test } from "../support/harness";
import {
  card,
  cards,
  center,
  childhoodPhoto,
  familyPhoto,
  hover,
  jumpTo,
  region,
  scrollArrow,
  scrollToY,
} from "./helpers";

test("for-sina full page", async ({ page }) => {
  await page.goto("/for-sina");
  await snap(page, "for-sina");
});

test("background full page and interactive states", async ({ page, viewport }) => {
  await page.goto("/background");
  await settle(page);
  await snap(page, "background");

  // On phones the floating audio player overlaps the arrow until the page moves a little.
  await scrollToY(page, 150);
  const arrow = await scrollArrow(page);
  const arrowFrame = await region(page, [arrow], { pad: 24 });
  await hover(page, arrow);
  await snap(page, "background-arrow-hover", arrowFrame);

  const { x, y } = await center(arrow);
  await page.mouse.click(x, y);
  await page.mouse.move(0, 0);
  await snap(page, "background-after-arrow", await region(page));

  const wide = (viewport?.width ?? 0) >= 768;
  for (let index = 0; index < cards.length; index++) {
    await jumpTo(card(page, index), 300);
    // Side-by-side cards share the height of the tallest one.
    const content = [page.getByText(cards[index].emoji), card(page, index)];
    if (wide) content.push(card(page, 0), card(page, 2));
    const frame = await region(page, content, { pad: 50, padBottom: 90 });
    await hover(page, card(page, index));
    await snap(page, `background-card-${index + 1}-hover`, frame);
  }

  for (const [name, photo] of [
    ["family", familyPhoto(page)],
    ["childhood", childhoodPhoto(page)],
  ] as const) {
    await jumpTo(photo, 150);
    const frame = await region(page, [photo], { pad: 40 });
    await hover(page, photo);
    await snap(page, `background-${name}-photo-hover`, frame);
  }
});
