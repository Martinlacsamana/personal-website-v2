import { expect, settle, snap, test } from '../support/harness';
import {
  card,
  cardContent,
  cardTexts,
  center,
  childhoodPhoto,
  familyPhoto,
  hover,
  intro,
  jumpTo,
  region,
  scrollArrow,
  visibleOpacity,
  waitForScrollEnd,
} from './helpers';

test('for-sina full page', async ({ page }) => {
  await page.goto('/for-sina');
  await settle(page);
  await snap(page, 'for-sina');
});

test.describe('background', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/background');
    await settle(page);
  });

  test('full page', async ({ page }) => {
    await snap(page, 'background');
  });

  test('down arrow hover and the view after clicking it', async ({ page, hasTouch }) => {
    await page.evaluate(() => window.scrollTo({ top: 150, behavior: 'instant' }));
    const arrow = await scrollArrow(page);
    if (!hasTouch) {
      await hover(page, arrow);
      await snap(page, 'background-arrow-hover', await region(page, [arrow], 24));
    }

    const { x, y } = await center(arrow);
    await page.mouse.click(x, y);
    await page.mouse.move(0, 0);
    await expect(intro(page)).toBeInViewport({ ratio: 1 });
    await waitForScrollEnd(page);
    await expect.poll(() => visibleOpacity(intro(page))).toBe(1);
    // Padding larger than the viewport frames everything below the navbar.
    await snap(page, 'background-after-arrow', await region(page, [intro(page)], 2000));
  });

  test('hover states', async ({ page, hasTouch, viewport }) => {
    test.skip(hasTouch, 'Hover needs a mouse');
    const wide = (viewport?.width ?? 0) >= 768;

    for (const index of cardTexts.keys()) {
      const target = card(page, index);
      await jumpTo(target, 300);
      // Side-by-side cards share the height of the tallest one.
      const content = wide ? [...cardContent(page, index), card(page, 2)] : cardContent(page, index);
      const frame = await region(page, content, 60, 100);
      await hover(page, target);
      await snap(page, `background-card-${index + 1}-hover`, frame);
    }

    const photos = [
      ['family', familyPhoto(page)],
      ['childhood', childhoodPhoto(page)],
    ] as const;
    for (const [name, photo] of photos) {
      await jumpTo(photo, 150);
      const frame = await region(page, [photo], 40);
      await hover(page, photo);
      await snap(page, `background-${name}-photo-hover`, frame);
    }
  });
});
