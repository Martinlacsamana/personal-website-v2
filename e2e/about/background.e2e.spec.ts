import { expect, test } from '../support/harness';
import {
  box,
  card,
  cardTexts,
  center,
  childhoodPhoto,
  expectRevealed,
  familyPhoto,
  hero,
  intro,
  jumpTo,
  loveHeading,
  quote,
  rootsHeading,
  scrollArrow,
  visibleOpacity,
} from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto('/background');
});

test('reveals every section in reading order while scrolling', async ({ page }) => {
  const sections = [
    hero(page),
    intro(page),
    loveHeading(page),
    card(page, 0),
    page.getByText('My why'),
    page.getByText(/Love fuels everything I do/),
    rootsHeading(page),
    page.getByText(/the son of immigrant parents/),
    page.getByText('And when you feel lost, lead with love.'),
    childhoodPhoto(page),
    quote(page),
  ];

  await expect(hero(page)).toBeInViewport();
  await expect(intro(page)).toHaveText(
    'I am authentically myself - overtly ambitious, partly sarcastic, and perpetually caffeinated. Most importantly...',
  );

  let previous = -Infinity;
  for (const section of sections) {
    await expectRevealed(section);
    const top = (await box(section)).y + (await page.evaluate(() => window.scrollY));
    expect(top).toBeGreaterThan(previous);
    previous = top;
  }
});

test('shows the three cards and both photos', async ({ page, viewport }) => {
  const wide = (viewport?.width ?? 0) >= 768;

  await expect(page.getByText('✨')).toBeAttached();
  await expect(page.getByText('🎁')).toBeAttached();
  await expect(page.getByText('🚪')).toBeAttached();
  for (const index of cardTexts.keys()) await expectRevealed(card(page, index));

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

test('down arrow scrolls to the intro, and the hero replays on return', async ({ page }) => {
  await expect.poll(() => visibleOpacity(hero(page))).toBe(1);
  await expect(intro(page)).not.toBeInViewport();

  // On phones the floating audio player overlaps the arrow until the page moves a little.
  await page.evaluate(() => window.scrollTo({ top: 150, behavior: 'instant' }));
  const arrow = await center(await scrollArrow(page));
  await page.mouse.click(arrow.x, arrow.y);

  await expect(intro(page)).toBeInViewport({ ratio: 1 });
  await expect.poll(() => visibleOpacity(intro(page))).toBe(1);
  await expect.poll(async () => (await box(intro(page))).y).toBeLessThan(300);
  expect((await box(intro(page))).y).toBeGreaterThan(100);

  // The hero resets once it leaves the viewport.
  await expect.poll(() => visibleOpacity(hero(page))).toBe(0.5);
  await jumpTo(quote(page));
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => visibleOpacity(hero(page))).toBe(1);
  expect(await visibleOpacity(intro(page))).toBe(1);
});

test('hovering a card lifts it', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Hover needs a mouse');
  const target = card(page, 0);
  await expectRevealed(target);
  await expect
    .poll(async () => {
      const before = (await box(target)).y;
      await page.waitForTimeout(100);
      return (await box(target)).y - before;
    })
    .toBe(0);

  const rest = (await box(target)).y;
  const point = await center(target);
  await page.mouse.move(point.x, point.y);
  await expect.poll(async () => Math.round(rest - (await box(target)).y)).toBe(6);

  await page.mouse.move(0, 0);
  await expect.poll(async () => Math.round(rest - (await box(target)).y)).toBe(0);
});
