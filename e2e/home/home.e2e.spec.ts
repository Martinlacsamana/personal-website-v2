import type { Locator } from '@playwright/test';
import { expect, settle, test } from '../support/harness';
import {
  block, centerOn, experienceHeading, experienceLink, experiences, mealsCallout,
  projectLink, projects, role, shownOpacity, technologies, terminalLines, viewportWidth, visibleText,
} from './content';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await settle(page);
});

const box = async (target: Locator) => (await target.boundingBox())!;

test('introduces the owner and types out the terminal', async ({ page }) => {
  await expect(page).toHaveTitle('Martin Lacsamana | Software Engineer');
  await expect(page.getByText('Introducing', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Martin Lacsamana', level: 1 })).toBeVisible();
  await expect(page.getByText(role)).toBeVisible();
  await expect(page.getByRole('img', { name: 'Martin Lacsamana' })).toBeVisible();
  await expect(page.getByText('(AI-generated)')).toBeVisible();

  let previousTop = -Infinity;
  for (const line of terminalLines) {
    const text = page.getByText(line);
    await expect(text).toBeVisible();
    const { y } = await box(text);
    expect(y).toBeGreaterThan(previousTop);
    previousTop = y;
  }
});

test('shows technology logos and labels them on hover', async ({ page }) => {
  for (const tech of technologies) {
    await expect(page.getByAltText(`${tech} logo`).first()).toBeAttached();
  }
  const logo = page.getByAltText(`${technologies[0]} logo`).first();
  const label = page.getByText('Technologies Used');
  await centerOn(logo);
  await expect.poll(() => shownOpacity(label)).toBe(0);

  const { y, height } = await box(logo);
  await page.mouse.move(viewportWidth(page) / 2, y + height / 2);
  await expect.poll(() => shownOpacity(label)).toBe(1);
  await expect.poll(() => shownOpacity(logo)).toBeLessThan(0.5);

  await page.mouse.move(0, 0);
  await expect.poll(() => shownOpacity(label)).toBe(0);
});

test('clicking the meals callout scrolls to the role behind it', async ({ page }) => {
  const [oldest] = experiences;
  const heading = experienceHeading(page, oldest.company, oldest.years);
  await centerOn(mealsCallout(page));
  await expect(mealsCallout(page)).toContainText('Leveraged technology to raise');
  await expect(mealsCallout(page)).toContainText('for children in need.');
  await expect(heading).not.toBeInViewport();

  await mealsCallout(page).click();
  await expect(heading).toBeInViewport();
  await expect(page).toHaveURL('/');
});

test('lists work experience in the order for this screen size', async ({ page }) => {
  const width = viewportWidth(page);
  const sectionHeading = page.getByRole('heading', { name: 'WORK EXPERIENCE' });
  if (width >= 768) {
    await expect(sectionHeading).toBeVisible();
    await expect(page.getByText('Striving to develop impactful tech.')).toBeVisible();
  } else {
    await expect(sectionHeading).toBeHidden();
  }

  const tops: number[] = [];
  for (const { company, title, years, summary } of experiences) {
    const heading = experienceHeading(page, company, years);
    await expect(heading).toBeVisible();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(visibleText(page, summary)).toBeVisible();
    tops.push((await box(heading)).y);
  }
  const onScreen = width < 640 ? tops : [...tops].reverse();
  expect(onScreen).toEqual([...tops].sort((a, b) => a - b));
});

test('experience images link to company sites', async ({ page, context }) => {
  const linked = experiences.filter((e) => e.url);
  await expect(page.getByRole('link', { name: 'Visit Website' })).toHaveCount(linked.length);
  for (const { url } of linked) {
    const link = experienceLink(page, url!);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
  }

  const elavize = experiences[1];
  const card = block(page, experienceHeading(page, elavize.company, elavize.years), page.getByRole('img'));
  const image = card.getByRole('img');
  const badge = card.getByText('Under Construction');
  await centerOn(image);
  await expect.poll(() => shownOpacity(badge)).toBe(0);
  await image.hover();
  await expect.poll(() => shownOpacity(badge)).toBe(1);

  const { url } = experiences[4];
  await context.route('https://cursor.com/**', (route) => route.fulfill({ body: 'Company site' }));
  const link = experienceLink(page, url!);
  await centerOn(link);
  const opened = page.waitForEvent('popup');
  await link.click();
  await expect(await opened).toHaveURL('https://cursor.com/');
});

test('lists projects with their technologies and links', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'PROJECTS' })).toBeVisible();
  await expect(page.getByText('From passion projects to quick builds.')).toBeVisible();

  const tops = new Set<number>();
  for (const { title, summary, tech, links } of projects) {
    const card = block(page, page.getByText(title, { exact: true }), page.getByRole('link'));
    await expect(card.getByText(summary)).toBeVisible();
    for (const name of tech) await expect(card.getByText(name, { exact: true })).toBeVisible();
    await expect(card.getByRole('link')).toHaveCount(Object.keys(links).length);
    for (const [label, url] of Object.entries(links)) {
      const link = projectLink(page, label, url);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).toHaveAttribute('rel', /noopener/);
    }
    tops.add(Math.round((await box(card)).y));
  }
  const width = viewportWidth(page);
  const columns = width >= 1024 ? 3 : width >= 768 ? 2 : 1;
  expect(tops.size).toBe(Math.ceil(projects.length / columns));
});

test('keyboard users can reach and open project links', async ({ page, context }) => {
  const { Demo, Github } = projects[2].links as Record<string, string>;
  await context.route('https://github.com/**', (route) => route.fulfill({ body: 'Repository' }));
  await projectLink(page, 'Demo', Demo).focus();
  await page.keyboard.press('Tab');
  await expect(projectLink(page, 'Github', Github)).toBeFocused();

  const opened = page.waitForEvent('popup');
  await page.keyboard.press('Enter');
  await expect(await opened).toHaveURL(Github);
});
