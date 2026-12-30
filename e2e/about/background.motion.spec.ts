import { settle, snapAt, test } from '../support/harness';
import {
  card,
  cardContent,
  childhoodPhoto,
  familyPhoto,
  hover,
  intro,
  jumpTo,
  loveHeading,
  quote,
  region,
  rootsHeading,
} from './helpers';

// Timing is the same at every width, so frames are captured on desktop,
// plus the hero entrance on mobile where the lamp is clipped.
test.describe('background motion', () => {
  test.beforeEach(async ({ page }, testInfo) => {
    const onMobile = testInfo.project.name === 'mobile' && testInfo.title.startsWith('hero');
    test.skip(testInfo.project.name !== 'desktop' && !onMobile, 'Covered on desktop');
    await page.goto('/background');
  });

  for (const ms of [200, 700, 1200]) {
    test(`hero entrance at ${ms}ms`, async ({ page }) => {
      await snapAt(page, `background-hero-${ms}ms`, ms);
    });
  }

  test('intro reveal', async ({ page }) => {
    await jumpTo(intro(page));
    await snapAt(page, 'background-intro-200ms', 200, await region(page, [intro(page)], 60));
  });

  test('staggered card reveal', async ({ page }) => {
    await jumpTo(loveHeading(page), 150);
    const frame = await region(
      page,
      [loveHeading(page), ...cardContent(page, 0), ...cardContent(page, 2)],
      60,
    );
    await snapAt(page, 'background-cards-300ms', 300, frame);
  });

  test('roots reveal', async ({ page }) => {
    await jumpTo(rootsHeading(page), 150);
    const frame = await region(page, [rootsHeading(page), familyPhoto(page)], 60);
    await snapAt(page, 'background-roots-300ms', 300, frame);
  });

  test('closing reveal', async ({ page }) => {
    await jumpTo(childhoodPhoto(page), 130);
    const frame = await region(page, [childhoodPhoto(page), quote(page)], 40, 100);
    await snapAt(page, 'background-closing-500ms', 500, frame);
  });

  test('card hover transition', async ({ page }) => {
    await settle(page);
    await jumpTo(card(page, 0), 300);
    const frame = await region(page, [...cardContent(page, 0), card(page, 2)], 60, 100);
    await hover(page, card(page, 0));
    await snapAt(page, 'background-card-hover-150ms', 150, frame);
  });
});
