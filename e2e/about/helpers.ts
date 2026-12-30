import type { Locator, Page } from '@playwright/test';
import { expect } from '../support/harness';

export const hero = (page: Page) =>
  page.getByRole('heading', { level: 1, name: /Behind the Computer\s*who am I\?/ });

export const intro = (page: Page) =>
  page.getByRole('heading', { name: /I am authentically myself/ });

export const loveHeading = (page: Page) =>
  page.getByRole('heading', { name: 'I lead with love.' });

export const rootsHeading = (page: Page) =>
  page.getByRole('heading', { name: /It stems from my roots/ });

export const cardTexts = [
  'Complimenting a dope earring',
  'Buying a matching smiski',
  'Offering to hold the door',
];

export const card = (page: Page, index: number) => page.getByText(cardTexts[index]);

export const familyPhoto = (page: Page) => page.getByRole('img', { name: 'Family journey' });

export const childhoodPhoto = (page: Page) =>
  page.getByRole('img', { name: 'Watching my brothers' });

export const quote = (page: Page) => page.getByText(/My mission became clear/);

/**
 * The hero's down arrow has no role or accessible name today. Find the one
 * clickable control between the hero heading and the intro, whether it is a
 * button, a link, or an element with a pointer cursor.
 */
export async function scrollArrow(page: Page): Promise<Locator> {
  const below = await intro(page).elementHandle();
  await hero(page).evaluate((heading, next) => {
    if (!next) return;
    const top = heading.getBoundingClientRect().bottom;
    const bottom = next.getBoundingClientRect().top;
    const candidates = Array.from(document.body.querySelectorAll<HTMLElement>('*')).filter((el) => {
      const box = el.getBoundingClientRect();
      if (!box.width || box.top < top || box.bottom > bottom) return false;
      const clickable =
        el.matches('a, button, [role="button"]') || getComputedStyle(el).cursor === 'pointer';
      if (!clickable) return false;
      // Skip floating site chrome such as the audio player.
      for (let node: Element | null = el; node; node = node.parentElement) {
        if (['fixed', 'sticky'].includes(getComputedStyle(node).position)) return false;
      }
      return true;
    });
    candidates[0]?.setAttribute('data-e2e-scroll-arrow', '');
  }, below);
  const arrow = page.locator('[data-e2e-scroll-arrow]');
  await expect(arrow, 'down arrow below the hero heading').toBeVisible();
  return arrow;
}

/** Opacity as the user sees it, including faded ancestors. */
export function visibleOpacity(target: Locator): Promise<number> {
  return target.evaluate((el) => {
    let opacity = 1;
    for (let node: Element | null = el; node; node = node.parentElement) {
      opacity *= Number(getComputedStyle(node).opacity);
    }
    return opacity;
  });
}

/** Jump (skipping smooth scroll) so the target sits `offset` px below the viewport top. */
export async function jumpTo(target: Locator, offset = 200) {
  await target.evaluate((el, offset) => {
    const top = window.scrollY + el.getBoundingClientRect().top - offset;
    window.scrollTo({ top, behavior: 'instant' });
  }, offset);
}

export async function expectRevealed(target: Locator) {
  await jumpTo(target);
  await expect(target).toBeInViewport();
  await expect.poll(() => visibleOpacity(target)).toBe(1);
}

export async function box(target: Locator) {
  const rect = await target.boundingBox();
  if (!rect) throw new Error('Element has no layout box');
  return rect;
}

/** Center of the target in viewport coordinates. */
export async function center(target: Locator) {
  const rect = await box(target);
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}
