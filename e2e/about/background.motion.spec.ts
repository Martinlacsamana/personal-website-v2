import { advance, markTime, settle, test, type Locator, type Page } from "../support/harness";
import {
  card,
  childhoodPhoto,
  familyPhoto,
  frames,
  hover,
  intro,
  jumpAndSettle,
  jumpTo,
  loveHeading,
  rootsHeading,
  scrollToY,
} from "./helpers";

type Reveal = { name: string; target: (page: Page) => Locator; times: number[]; offset?: number };

const reveals: Reveal[] = [
  { name: "intro", target: intro, times: [200], offset: 400 },
  { name: "cards", target: loveHeading, times: [150, 400] },
  { name: "why", target: (page) => page.getByText("My why"), times: [300], offset: 300 },
  { name: "roots", target: rootsHeading, times: [250] },
  { name: "closing", target: childhoodPhoto, times: [250, 600], offset: 120 },
];

/** Collapses the navbar first, so its resize doesn't overlap the reveal being captured. */
async function collapseNavbar(page: Page) {
  await scrollToY(page, 60);
  await markTime(page);
  await advance(page, 800);
}

test.describe("background motion", () => {
  // Timing is the same at every width. Mobile adds the stacked layout.
  test.skip(({ viewport }) => viewport?.width === 820, "Covered by desktop and mobile");

  test.beforeEach(async ({ page }) => {
    await page.goto("/background");
  });

  test("hero entrance", async ({ page }) => {
    await frames(page, "background-hero", [200, 700, 1500]);
  });

  // Each reveal starts from a fresh load, because reveals play only once.
  for (const { name, target, times, offset = 150 } of reveals) {
    test(`${name} reveal`, async ({ page, viewport }) => {
      const stacked = (viewport?.width ?? 0) < 768;
      const anchor = name === "roots" && stacked ? familyPhoto(page) : target(page);
      await collapseNavbar(page);
      await jumpTo(anchor, offset);
      await frames(page, `background-${name}`, times);
    });
  }

  test("card hover transition", async ({ page }) => {
    // The third card reuses its 300ms stagger delay on hover.
    await settle(page);
    await jumpAndSettle(page, card(page, 2), 400);
    await hover(page, card(page, 2));
    await frames(page, "background-card-hover", [400]);
  });
});
