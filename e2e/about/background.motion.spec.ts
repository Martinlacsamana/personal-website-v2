import { advance, markTime, snapAt, test, type Locator, type Page } from "../support/harness";
import {
  card,
  childhoodPhoto,
  familyPhoto,
  hover,
  intro,
  jumpTo,
  loveHeading,
  rootsHeading,
} from "./helpers";

type Reveal = { name: string; target: (page: Page) => Locator; frames: number[]; offset?: number };

const reveals: Reveal[] = [
  { name: "intro", target: intro, frames: [200], offset: 400 },
  { name: "cards", target: loveHeading, frames: [150, 400] },
  { name: "why", target: (page) => page.getByText("My why"), frames: [300], offset: 300 },
  { name: "roots", target: rootsHeading, frames: [250] },
  { name: "closing", target: childhoodPhoto, frames: [250, 600], offset: 120 },
];

test.describe("background motion", () => {
  // Timing is the same at every width. Mobile adds the stacked layout.
  test.skip(({ viewport }) => viewport?.width === 820, "Covered by desktop and mobile");

  test.beforeEach(async ({ page }) => {
    await page.goto("/background");
  });

  test("hero entrance", async ({ page }) => {
    for (const ms of [200, 700, 1500]) await snapAt(page, `background-hero-${ms}`, ms);
  });

  // Each reveal starts from a fresh load, because reveals play only once.
  for (const { name, target, frames, offset = 150 } of reveals) {
    test(`${name} reveal`, async ({ page, viewport }) => {
      const stacked = (viewport?.width ?? 0) < 768;
      const anchor = name === "roots" && stacked ? familyPhoto(page) : target(page);
      await jumpTo(anchor, offset);
      await markTime(page);
      for (const ms of frames) await snapAt(page, `background-${name}-${ms}`, ms);
    });
  }

  test("card hover transition", async ({ page }) => {
    // The third card reuses its 300ms stagger delay on hover.
    await jumpTo(card(page, 2), 400);
    await markTime(page);
    await advance(page, 1500);
    await markTime(page);
    await hover(page, card(page, 2));
    await snapAt(page, "background-card-hover-400", 400);
  });
});
