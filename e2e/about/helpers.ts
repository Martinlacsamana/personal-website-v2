import { expect, type Locator, type Page } from "../support/harness";

export const hero = (page: Page) =>
  page.getByRole("heading", { level: 1, name: /Behind the Computer\s*who am I\?/ });

export const intro = (page: Page) =>
  page.getByRole("heading", { name: /I am authentically myself/ });

export const loveHeading = (page: Page) =>
  page.getByRole("heading", { name: "I lead with love." });

export const rootsHeading = (page: Page) =>
  page.getByRole("heading", { name: /It stems from my roots/ });

export const cards = [
  { emoji: "✨", text: "Complimenting a dope earring that my barista is wearing." },
  { emoji: "🎁", text: "Buying a matching smiski for my coworker" },
  { emoji: "🚪", text: "Offering to hold the door for a person" },
];

export const card = (page: Page, index: number) => page.getByText(cards[index].text);

export const familyPhoto = (page: Page) => page.getByRole("img", { name: "Family journey" });

export const childhoodPhoto = (page: Page) =>
  page.getByRole("img", { name: "Watching my brothers" });

export const quote = (page: Page) => page.getByText(/My mission became clear/);

/**
 * The hero's down arrow has no role or accessible name today. Find the one
 * clickable control between the hero heading and the intro, whether it is a
 * button, a link, or an element with a pointer cursor.
 */
export async function scrollArrow(page: Page): Promise<Locator> {
  const next = await intro(page).elementHandle();
  await hero(page).evaluate((heading, next) => {
    if (!next) return;
    const top = heading.getBoundingClientRect().bottom;
    const bottom = next.getBoundingClientRect().top;
    const isFloating = (el: Element) => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        if (["fixed", "sticky"].includes(getComputedStyle(node).position)) return true;
      }
      return false;
    };
    const arrow = Array.from(document.body.querySelectorAll("*")).find((el) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || rect.top < top || rect.bottom > bottom) return false;
      const clickable =
        el.matches('a, button, [role="button"]') || getComputedStyle(el).cursor === "pointer";
      // Floating site chrome, such as the audio player, can overlap the hero.
      return clickable && !isFloating(el);
    });
    arrow?.setAttribute("data-e2e-scroll-arrow", "");
  }, next);
  const arrow = page.locator("[data-e2e-scroll-arrow]");
  await expect(arrow, "down arrow below the hero heading").toBeVisible();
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

export async function scrollToY(page: Page, top: number) {
  await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), top);
}

/** Jumps so the target sits `offset` px below the top of the viewport. */
export async function jumpTo(target: Locator, offset = 200) {
  await target.evaluate((el, offset) => {
    const top = window.scrollY + el.getBoundingClientRect().top - offset;
    window.scrollTo({ top, behavior: "instant" });
  }, offset);
}

export async function expectRevealed(target: Locator) {
  await jumpTo(target);
  await expect(target).toBeInViewport();
  await expect.poll(() => visibleOpacity(target)).toBe(1);
}

export async function box(target: Locator) {
  const rect = await target.boundingBox();
  if (!rect) throw new Error("Element has no layout box");
  return rect;
}

/** Center of the target. The arrow bounces, so pointer moves use coordinates. */
export async function center(target: Locator) {
  const rect = await box(target);
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

export async function hover(page: Page, target: Locator) {
  const { x, y } = await center(target);
  await page.mouse.move(x, y);
}

/** Waits until smooth scrolling has stopped. */
export async function waitForScrollEnd(page: Page) {
  let last = -1;
  await expect
    .poll(
      async () => {
        const now = await page.evaluate(() => window.scrollY);
        const stopped = now === last;
        last = now;
        return stopped;
      },
      { intervals: [250] },
    )
    .toBe(true);
}

/**
 * An invisible frame around the given content, used only to crop a capture.
 * It leaves room for glow and does not depend on wrapper markup.
 * With no targets it covers the whole viewport.
 */
export async function region(
  page: Page,
  targets: Locator[] = [],
  { pad = 60, padBottom = pad } = {},
): Promise<Locator> {
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  const rects = targets.length
    ? await Promise.all(targets.map(box))
    : [{ x: 0, y: 0, width, height }];
  const left = Math.max(0, Math.floor(Math.min(...rects.map((r) => r.x)) - pad));
  const top = Math.max(0, Math.floor(Math.min(...rects.map((r) => r.y)) - pad));
  const right = Math.min(width, Math.ceil(Math.max(...rects.map((r) => r.x + r.width)) + pad));
  const bottom = Math.min(
    height,
    Math.ceil(Math.max(...rects.map((r) => r.y + r.height)) + padBottom),
  );
  await page.evaluate(
    ([left, top, width, height]) => {
      document.querySelector("[data-e2e-region]")?.remove();
      const frame = document.createElement("div");
      frame.setAttribute("data-e2e-region", "");
      frame.setAttribute("aria-hidden", "true");
      Object.assign(frame.style, {
        position: "fixed",
        pointerEvents: "none",
        left: `${left}px`,
        top: `${top}px`,
        width: `${width}px`,
        height: `${height}px`,
      });
      document.body.append(frame);
    },
    [left, top, right - left, bottom - top],
  );
  return page.locator("[data-e2e-region]");
}
