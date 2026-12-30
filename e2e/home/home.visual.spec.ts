import type { Locator, Page } from '@playwright/test';
import { settle, snap, test } from '../support/harness';
import {
  calloutBlock, carouselBlock, centerOn, experienceCard, experiences, linkTo, logo,
  mealsCallout, pointAt, pointAtCarousel, projectCard, projects, technologies, terminalBlock,
} from './content';

const [, unlinked, , , current] = experiences;
const project = projects[2];

async function snapHover(page: Page, name: string, hovered: Locator, frame: Locator) {
  await centerOn(frame);
  await pointAt(page, hovered);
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

test('full page', async ({ page }, testInfo) => {
  await snap(page, 'full-page');
  if (testInfo.project.name === 'desktop') {
    // The terminal colors follow the system theme. One width is enough to cover that.
    await page.emulateMedia({ colorScheme: 'dark' });
    await centerOn(terminalBlock(page));
    await snap(page, 'terminal-dark-scheme', terminalBlock(page));
  }
});

test('hover and focus states', async ({ page }) => {
  await centerOn(logo(page, technologies[0]));
  await pointAtCarousel(page);
  await snap(page, 'carousel-hover', carouselBlock(page));
  await page.mouse.move(0, 0);

  await snapHover(page, 'callout-hover', mealsCallout(page), calloutBlock(page));

  const site = linkTo(page, 'Visit Website', 'https://cursor.com');
  await snapHover(page, 'experience-hover', site, experienceCard(page, current));
  await snapFocus(page, 'experience-focus', site, experienceCard(page, current));
  const unlinkedCard = experienceCard(page, unlinked);
  await snapHover(page, 'experience-unlinked-hover', unlinkedCard.getByRole('img'), unlinkedCard);

  const card = projectCard(page, project);
  const demo = linkTo(page, 'Demo', project.links.Demo);
  await snapHover(page, 'project-badge-hover', card.getByText('Redux', { exact: true }), card);
  await snapHover(page, 'project-link-hover', demo, card);
  await snapFocus(page, 'project-link-focus', demo, card);
});
