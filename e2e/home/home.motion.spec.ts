import { advance, expect, markTime, settle, snapAt, test } from '../support/harness';
import {
  box, calloutBlock, centerOn, experienceCard, experiences, heroBlock, linkTo, logo,
  mealsCallout, pointAt, pointAtCarousel, projectCard, projects, role,
  terminalBlock, terminalLines, viewportWidth,
} from './content';

test('typewriter key frames', async ({ page }) => {
  await page.goto('/');
  await snapAt(page, 'hero-typing-700', 700, heroBlock(page));
  await expect(page.getByText(role)).toHaveCount(0);

  const terminal = terminalBlock(page);
  await centerOn(terminal);
  // Mid first line, lingering cursor, mid second line, the pause after "...", and the end.
  for (const ms of [2400, 3500, 5000, 10200, 12000]) {
    await snapAt(page, `terminal-${ms}`, ms, terminal);
  }
  await expect(page.getByText(terminalLines[5])).toBeVisible();
});

test('carousel drift and hover fade', async ({ page }) => {
  await page.goto('/');
  const moving = logo(page, 'NextJS');
  await centerOn(moving);
  await snapAt(page, 'carousel-0', 0);
  const start = (await box(moving)).x;
  await snapAt(page, 'carousel-4000', 4000);
  expect((await box(moving)).x).toBeLessThan(start);

  await markTime(page);
  await pointAtCarousel(page);
  await snapAt(page, 'carousel-hover-100', 100);
  await snapAt(page, 'carousel-hover-1000', 1000);
});

test('scroll reveal key frames', async ({ page }) => {
  await page.goto('/');
  const first = experienceCard(page, experiences[viewportWidth(page) < 640 ? 0 : 4]);
  // Refresh measured positions, then bring in only the first card so the stagger can't vary.
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await advance(page, 100);
  await first.evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await markTime(page);
  await snapAt(page, 'experience-reveal-700', 700);
  await snapAt(page, 'experience-reveal-2500', 2500);
});

test.describe('hover transitions', () => {
  test.skip(({ viewport }) => viewport!.width < 1024, 'Timing is the same at every width');

  test('key frames', async ({ page }) => {
    await page.goto('/');
    await settle(page);

    const project = projects[2];
    const cases = [
      ['callout-hover-100', mealsCallout(page), calloutBlock(page)],
      ['experience-hover-100', linkTo(page, 'Visit Website', 'https://cursor.com'), experienceCard(page, experiences[4])],
      ['project-hover-100', linkTo(page, 'Demo', project.links.Demo), projectCard(page, project)],
    ] as const;
    for (const [name, hovered, frame] of cases) {
      await page.mouse.move(0, 0);
      await centerOn(frame);
      await advance(page, 500);
      await markTime(page);
      await pointAt(page, hovered);
      await snapAt(page, name, 100, frame);
    }
  });
});
