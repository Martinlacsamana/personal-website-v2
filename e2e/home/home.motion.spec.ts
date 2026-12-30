import { expect, settle, snapAt, test } from '../support/harness';
import {
  box, calloutBlock, carouselBlock, centerOn, experienceCard, experiences, heroBlock, linkTo,
  logo, mealsCallout, pointAt, projectCard, projects, role, terminalBlock, terminalLines,
} from './content';

test('typewriter key frames', async ({ page }) => {
  await page.goto('/');
  await snapAt(page, 'hero-typing', 700, heroBlock(page));
  await expect(page.getByText(role)).toHaveCount(0);

  // Mid first line, lingering cursor, mid second line, the pause after "...", and the end.
  for (const ms of [2400, 3500, 5000, 10200, 12000]) {
    await snapAt(page, `terminal-${ms}ms`, ms, terminalBlock(page));
  }
  await expect(page.getByText(terminalLines[5])).toBeVisible();
});

test('carousel drift', async ({ page }) => {
  await page.goto('/');
  const first = logo(page, 'NextJS');
  await centerOn(first);
  await snapAt(page, 'carousel-0s', 0, carouselBlock(page));
  const start = (await box(first)).x;
  await snapAt(page, 'carousel-10s', 10000, carouselBlock(page));
  expect((await box(first)).x).toBeLessThan(start);
});

test('scroll reveal key frames', async ({ page }) => {
  await page.goto('/');
  const card = experienceCard(page, experiences[0]);
  await centerOn(card);
  await snapAt(page, 'experience-reveal-mid', 600, card);
  await snapAt(page, 'experience-reveal-end', 2500, card);
});

test('hover transition key frames', async ({ page }) => {
  await page.goto('/');
  await settle(page);

  const project = projects[2];
  const cases = [
    ['callout-hover-mid', mealsCallout(page), calloutBlock(page)],
    ['experience-hover-mid', linkTo(page, 'Visit Website', 'https://cursor.com'), experienceCard(page, experiences[4])],
    ['project-hover-mid', linkTo(page, 'Demo', project.links.Demo), projectCard(page, project)],
  ] as const;
  for (const [name, hovered, frame] of cases) {
    await centerOn(frame);
    await pointAt(page, hovered);
    await snapAt(page, name, 150, frame);
  }
});
