import { advance, expect, markTime, settle, snapAt, test } from '../support/harness';
import {
  box, calloutBlock, centerOn, experienceCard, experiences, heroBlock, linkTo,
  logo, mealsCallout, pointAt, pointAtCarousel, projectCard, projects, role, terminalBlock,
  terminalLines, viewportWidth,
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
  await snapAt(page, 'carousel-8000', 8000);
  expect((await box(moving)).x).toBeLessThan(start);

  await markTime(page);
  await pointAtCarousel(page);
  await snapAt(page, 'carousel-hover-150', 150);
  await snapAt(page, 'carousel-hover-1000', 1000);
});

test('scroll reveal key frames', async ({ page }) => {
  await page.goto('/');
  const first = viewportWidth(page) < 640 ? experiences[0] : experiences[4];
  const card = experienceCard(page, first);
  await centerOn(card);
  await markTime(page);
  await snapAt(page, 'experience-reveal-700', 700);
  await snapAt(page, 'experience-reveal-2500', 2500);
});

test('hover transition key frames', async ({ page }) => {
  await page.goto('/');
  await settle(page);

  const project = projects[2];
  const cases = [
    ['callout-hover-150', mealsCallout(page), calloutBlock(page)],
    ['experience-hover-150', linkTo(page, 'Visit Website', 'https://cursor.com'), experienceCard(page, experiences[4])],
    ['project-hover-150', linkTo(page, 'Demo', project.links.Demo), projectCard(page, project)],
  ] as const;
  for (const [name, hovered, frame] of cases) {
    await centerOn(frame);
    await advance(page, 500);
    await markTime(page);
    await pointAt(page, hovered);
    await snapAt(page, name, 150, frame);
  }
});
