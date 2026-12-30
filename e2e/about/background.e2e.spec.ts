import { expect, test } from "../support/harness";
import {
  box,
  card,
  cards,
  center,
  childhoodPhoto,
  expectRevealed,
  familyPhoto,
  hero,
  hover,
  intro,
  loveHeading,
  quote,
  rootsHeading,
  scrollArrow,
  scrollToY,
  visibleOpacity,
  waitForScrollEnd,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await page.goto("/background");
});

test("reveals every section in reading order while scrolling", async ({ page }) => {
  const sections = [
    hero(page),
    intro(page),
    loveHeading(page),
    card(page, 0),
    page.getByText("My why"),
    page.getByText(/Love fuels everything I do/),
    rootsHeading(page),
    page.getByText(/the son of immigrant parents/),
    page.getByText("And when you feel lost, lead with love."),
    childhoodPhoto(page),
    quote(page),
  ];

  await expect(hero(page)).toBeInViewport();
  await expect(intro(page)).toHaveText(
    "I am authentically myself - overtly ambitious, partly sarcastic, and perpetually caffeinated. Most importantly...",
  );
  expect(await visibleOpacity(quote(page))).toBe(0);

  let previous = -Infinity;
  for (const section of sections) {
    await expectRevealed(section);
    const top = (await box(section)).y + (await page.evaluate(() => window.scrollY));
    expect(top).toBeGreaterThan(previous);
    previous = top;
  }

  // Revealed sections stay visible after scrolling away.
  await scrollToY(page, 0);
  await expect.poll(() => visibleOpacity(hero(page))).toBe(1);
  expect(await visibleOpacity(quote(page))).toBe(1);
});

test("shows the three cards and both photos", async ({ page, viewport }) => {
  const wide = (viewport?.width ?? 0) >= 768;

  for (const [index, { emoji }] of Array.from(cards.entries())) {
    await expectRevealed(card(page, index));
    await expect(page.getByText(emoji)).toBeVisible();
  }
  const [first, second] = [await box(card(page, 0)), await box(card(page, 1))];
  if (wide) expect(second.x).toBeGreaterThan(first.x + first.width);
  else expect(second.y).toBeGreaterThan(first.y + first.height);

  for (const photo of [familyPhoto(page), childhoodPhoto(page)]) {
    await expectRevealed(photo);
    await expect
      .poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
      .toBe(true);
  }
  const [heading, photo] = [await box(rootsHeading(page)), await box(familyPhoto(page))];
  if (wide) expect(photo.x).toBeGreaterThan(heading.x + heading.width);
  else expect(photo.y).toBeGreaterThan(heading.y + heading.height);
});

test("down arrow scrolls to the intro and the hero replays on return", async ({ page }) => {
  await expect.poll(() => visibleOpacity(hero(page))).toBe(1);
  await expect(intro(page)).not.toBeInViewport();

  // On phones the floating audio player overlaps the arrow until the page moves a little.
  await scrollToY(page, 150);
  const { x, y } = await center(await scrollArrow(page));

  // The color change is too small for the pixel tolerance to catch reliably.
  const color = () =>
    page.evaluate(([x, y]) => {
      const el = document.elementFromPoint(x, y);
      return el ? getComputedStyle(el).color : "";
    }, [x, y]);
  const resting = await color();
  await page.mouse.move(x, y);
  await expect.poll(color).not.toBe(resting);

  await page.mouse.click(x, y);

  await expect(intro(page)).toBeInViewport({ ratio: 1 });
  await waitForScrollEnd(page);
  await expect.poll(() => visibleOpacity(intro(page))).toBe(1);
  const landing = (await box(intro(page))).y;
  expect(landing).toBeGreaterThan(150);
  expect(landing).toBeLessThan(260);

  // The hero dims once it leaves the viewport and plays again on return.
  await expect.poll(() => visibleOpacity(hero(page))).toBe(0.5);
  await scrollToY(page, 0);
  await expect.poll(() => visibleOpacity(hero(page))).toBe(1);
});

test("hovering a card lifts it", async ({ page }) => {
  const target = card(page, 0);
  await expectRevealed(target);
  const rest = (await box(target)).y;
  const lift = async () => Math.round(rest - (await box(target)).y);

  await hover(page, target);
  await expect.poll(lift).toBe(6);
  await page.mouse.move(0, 0);
  await expect.poll(lift).toBe(0);
});
