import { expect, settle, snap, test, type Page } from "../support/harness";

// Home and the 404 page are covered in both schemes by the home and chrome specs.
const ROUTES = [
  { path: "/background", name: "about" },
  { path: "/for-sina", name: "for-sina" },
];

/** The page canvas color, which shows on overscroll and is missing from screenshots. */
function canvasColor(page: Page) {
  return page.evaluate(() => {
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
  });
}

const SCHEMES = [
  { colorScheme: "light", canvas: [255, 255, 255] },
  { colorScheme: "dark", canvas: [29, 35, 42] },
] as const;

for (const { colorScheme, canvas } of SCHEMES) {
  test.describe(`${colorScheme} color scheme`, () => {
    test.use({ colorScheme });

    for (const { path, name } of ROUTES) {
      test(name, async ({ page }) => {
        await page.goto(path);
        expect(await page.evaluate((s) => matchMedia(`(prefers-color-scheme: ${s})`).matches, colorScheme)).toBe(true);
        const actual = await canvasColor(page);
        actual.forEach((channel, i) => expect(Math.abs(channel - canvas[i])).toBeLessThanOrEqual(3));

        await settle(page);
        await snap(page, `${name}-${colorScheme}`);
      });
    }
  });
}
