import { expect, settle, test } from '../support/harness';
import {
  box, carouselLabel, centerOn, experienceCard, experienceHeading, experiences, linkTo, logo,
  mealsCallout, pointAt, pointAtCarousel, projectCard, projects, role, shownOpacity,
  technologies, terminalLines, viewportWidth, visibleText,
} from './content';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await settle(page);
});

test('shows the hero, terminal, experience, and projects', async ({ page }) => {
  const width = viewportWidth(page);

  await test.step('hero and terminal', async () => {
    await expect(page).toHaveTitle('Martin Lacsamana | Software Engineer');
    const intro = page.getByText('Introducing', { exact: true });
    const name = page.getByRole('heading', { name: 'Martin Lacsamana', level: 1 });
    await expect(intro).toBeVisible();
    await expect(name).toBeVisible();
    await expect(intro).toHaveCSS('font-size', width < 640 ? '14px' : '16px');
    await expect(name).toHaveCSS('font-size', width < 640 ? '36px' : '48px');
    await expect(name).toHaveCSS('line-height', width < 640 ? '40px' : '48px');
    await expect(page.getByText(role)).toBeVisible();
    await expect(page.getByRole('img', { name: 'Martin Lacsamana' })).toBeVisible();
    await expect(page.getByText('(AI-generated)')).toBeVisible();

    let previousTop = -Infinity;
    for (const line of terminalLines) {
      await expect(page.getByText(line)).toBeVisible();
      const { y } = await box(page.getByText(line));
      expect(y).toBeGreaterThan(previousTop);
      previousTop = y;
    }
  });

  await test.step('theme follows the OS color scheme', async () => {
    // These shifts are too subtle for the pixel tolerance to catch reliably.
    const schemes = {
      dark: { canvas: 'oklch(0.253267 0.015896 252.418)', terminal: 'oklch(0.746477 0.0216 264.436)' },
      light: { canvas: 'oklch(1 0 0)', terminal: 'oklch(0.894994 0.011585 252.096)' },
    } as const;
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await expect(page.locator('html')).toHaveCSS('background-color', schemes[colorScheme].canvas);
      await expect(page.getByText(terminalLines[0])).toHaveCSS('color', schemes[colorScheme].terminal);
    }
  });

  await test.step('work experience', async () => {
    const sectionHeading = page.getByRole('heading', { name: 'WORK EXPERIENCE' });
    if (width >= 768) {
      await expect(sectionHeading).toBeVisible();
      await expect(page.getByText('Striving to develop impactful tech.')).toBeVisible();
    } else {
      await expect(sectionHeading).toBeHidden();
    }

    const tops: number[] = [];
    for (const experience of experiences) {
      const heading = experienceHeading(page, experience);
      await expect(heading).toBeVisible();
      await expect(page.getByRole('heading', { name: experience.title, exact: true })).toBeVisible();
      await expect(visibleText(page, experience.summary)).toBeVisible();
      tops.push((await box(heading)).y);
    }
    const topToBottom = [...tops].sort((a, b) => a - b);
    expect(width < 640 ? tops : [...tops].reverse()).toEqual(topToBottom);
  });

  if (width < 640) {
    await test.step('order flips at 640px', async () => {
      const size = page.viewportSize()!;
      await page.setViewportSize({ ...size, width: 640 });
      const oldest = await box(experienceHeading(page, experiences[0]));
      const newest = await box(experienceHeading(page, experiences[4]));
      expect(newest.y).toBeLessThan(oldest.y);
      await page.setViewportSize(size);
    });
  }

  await test.step('projects', async () => {
    await expect(page.getByRole('heading', { name: 'PROJECTS' })).toBeVisible();
    await expect(page.getByText('From passion projects to quick builds.')).toBeVisible();

    const columns = new Set<number>();
    for (const project of projects) {
      const card = projectCard(page, project);
      await expect(card.getByText(project.summary)).toBeVisible();
      for (const tech of project.tech) await expect(card.getByText(tech, { exact: true })).toBeVisible();
      await expect(card.getByRole('link')).toHaveCount(Object.keys(project.links).length);
      for (const [label, url] of Object.entries(project.links)) {
        await expect(linkTo(page, label, url)).toHaveAttribute('target', '_blank');
      }
      columns.add(Math.round((await box(card)).x));
    }
    expect(columns.size).toBe(width >= 1024 ? 3 : width >= 768 ? 2 : 1);
  });
});

test('hovering the carousel and an experience image reveals their labels', async ({ page }) => {
  for (const tech of technologies) await expect(logo(page, tech)).toBeAttached();

  const first = logo(page, technologies[0]);
  const label = carouselLabel(page);
  await centerOn(first);
  await expect.poll(() => shownOpacity(label)).toBe(0);
  await pointAtCarousel(page);
  await expect.poll(() => shownOpacity(label)).toBe(1);
  await expect.poll(() => shownOpacity(first)).toBeLessThan(0.5);
  await page.mouse.move(0, 0);
  await expect.poll(() => shownOpacity(label)).toBe(0);

  const card = experienceCard(page, experiences[1]);
  const image = card.getByRole('img');
  const badge = card.getByText('Under Construction');
  await centerOn(image);
  await expect.poll(() => shownOpacity(badge)).toBe(0);
  await pointAt(page, image);
  await expect.poll(() => shownOpacity(badge)).toBe(1);
});

test('clicking the meals callout scrolls to the role behind it', async ({ page }) => {
  const callout = mealsCallout(page);
  const heading = experienceHeading(page, experiences[0]);
  await callout.evaluate((el) => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await expect(callout).toContainText('Leveraged technology to raise');
  await expect(callout).toContainText('for children in need.');
  await expect(heading).not.toBeInViewport();

  await callout.click();
  // The role comes to rest in the top half of the screen.
  const half = page.viewportSize()!.height / 2;
  await expect.poll(async () => (await box(heading)).y).toBeLessThan(half);
  await expect(heading).toBeInViewport();
  await expect(page).toHaveURL('/');
});

test('experience and project links open in a new tab by mouse or keyboard', async ({ page }) => {
  const linked = experiences.flatMap(({ url }) => (url ? [url] : []));
  await expect(page.getByRole('link', { name: 'Visit Website' })).toHaveCount(linked.length);
  for (const url of linked) {
    await expect(linkTo(page, 'Visit Website', url)).toHaveAttribute('target', '_blank');
  }

  const site = linkTo(page, 'Visit Website', 'https://cursor.com');
  await centerOn(site);
  const siteTab = page.waitForEvent('popup');
  await site.click();
  await expect(await siteTab).toHaveURL('https://cursor.com/');

  const { Demo, Github } = projects[2].links;
  await linkTo(page, 'Demo', Demo).focus();
  await page.keyboard.press('Tab');
  await expect(linkTo(page, 'Github', Github)).toBeFocused();
  const repoTab = page.waitForEvent('popup');
  await page.keyboard.press('Enter');
  await expect(await repoTab).toHaveURL(Github);
});
