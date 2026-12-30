import { expect, settle, snapAt, test } from '../support/harness';
import {
  block, centerOn, experienceHeading, experienceLink, experiences, mealsCallout,
  projectLink, projects, role, terminalLines,
} from './content';

test('typewriter key frames', async ({ page }) => {
  await page.goto('/');
  const hero = block(page, page.getByText('Introducing', { exact: true }), page.getByText('(AI-generated)'));
  await snapAt(page, 'hero-typing', 700, hero);
  await expect(page.getByText(role)).toHaveCount(0);

  const terminal = page.locator('pre').first().locator('..');
  for (const ms of [2500, 3500, 5000, 7600, 10200, 12000]) {
    await snapAt(page, `terminal-${ms}ms`, ms, terminal);
  }
  await expect(page.getByText(terminalLines[5])).toBeVisible();
});

test('carousel drift', async ({ page }) => {
  await page.goto('/');
  const logo = page.getByAltText('NextJS logo').first();
  const carousel = block(page, page.getByText('Technologies Used'), logo);
  await centerOn(carousel);
  await snapAt(page, 'carousel-0s', 0, carousel);
  const start = (await logo.boundingBox())!.x;
  await snapAt(page, 'carousel-10s', 10000, carousel);
  expect((await logo.boundingBox())!.x).toBeLessThan(start);
});

test('scroll reveal key frames', async ({ page }) => {
  await page.goto('/');
  const { company, years } = experiences[0];
  const card = block(page, experienceHeading(page, company, years), page.getByRole('img'));
  await centerOn(card);
  await snapAt(page, 'experience-reveal-mid', 600, card);
  await snapAt(page, 'experience-reveal-end', 2500, card);
});

test('hover transition key frames', async ({ page }) => {
  await page.goto('/');
  await settle(page);

  const callout = block(page, mealsCallout(page), page.getByText('84K', { exact: true }));
  await centerOn(callout);
  await mealsCallout(page).hover();
  await snapAt(page, 'callout-hover-mid', 150, callout);

  const { company, years, url } = experiences[4];
  const experience = block(page, experienceHeading(page, company, years), page.getByRole('img'));
  await centerOn(experience);
  await experienceLink(page, url!).hover();
  await snapAt(page, 'experience-hover-mid', 150, experience);

  const project = projects[2];
  const card = block(page, page.getByText(project.title, { exact: true }), page.getByRole('link'));
  await centerOn(card);
  await projectLink(page, 'Demo', (project.links as Record<string, string>).Demo).hover();
  await snapAt(page, 'project-hover-mid', 150, card);
});
