import type { Locator, Page } from '@playwright/test';
import { settle, snap, test } from '../support/harness';
import {
  block, centerOn, experienceHeading, experienceLink, experiences, mealsCallout,
  projectLink, projects, viewportWidth,
} from './content';

const [, elavize, , , current] = experiences;
const patent = projects[2];
const patentLinks = patent.links as Record<string, string>;

const experienceCard = (page: Page, { company, years }: { company: string; years: string }) =>
  block(page, experienceHeading(page, company, years), page.getByRole('img'));
const projectCard = (page: Page) =>
  block(page, page.getByText(patent.title, { exact: true }), page.getByRole('link'));

async function snapHover(page: Page, name: string, hovered: Locator, frame: Locator) {
  await centerOn(frame);
  await hovered.hover({ force: true });
  await snap(page, name, frame);
  await page.mouse.move(0, 0);
}

async function snapFocus(page: Page, name: string, focused: Locator, frame: Locator) {
  await centerOn(frame);
  await focused.focus();
  // A key press makes the browser treat the focus as keyboard focus.
  await page.keyboard.press('Shift');
  await snap(page, name, frame);
  await focused.blur();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await settle(page);
});

test('full page', async ({ page }) => {
  await snap(page, 'full-page');
});

test('hover states', async ({ page }) => {
  const label = page.getByText('Technologies Used');
  const carousel = block(page, label, page.getByAltText('Firebase logo'));
  await centerOn(carousel);
  const { y, height } = (await carousel.boundingBox())!;
  await page.mouse.move(viewportWidth(page) / 2, y + height / 2);
  await snap(page, 'carousel-hover', carousel);
  await page.mouse.move(0, 0);

  const callout = block(page, mealsCallout(page), page.getByText('84K', { exact: true }));
  await snapHover(page, 'callout-hover', mealsCallout(page), callout);

  await snapHover(page, 'experience-hover', experienceLink(page, current.url!), experienceCard(page, current));
  const unlinked = experienceCard(page, elavize);
  await snapHover(page, 'experience-unlinked-hover', unlinked.getByRole('img'), unlinked);

  const card = projectCard(page);
  await snapHover(page, 'project-hover', card.getByText(patent.summary), card);
  await snapHover(page, 'project-badge-hover', card.getByText('Redux', { exact: true }), card);
  await snapHover(page, 'project-link-hover', projectLink(page, 'Demo', patentLinks.Demo), card);
});

test('keyboard focus states', async ({ page }) => {
  await snapFocus(page, 'experience-focus', experienceLink(page, current.url!), experienceCard(page, current));
  await snapFocus(page, 'project-link-focus', projectLink(page, 'Github', patentLinks.Github), projectCard(page));
});
