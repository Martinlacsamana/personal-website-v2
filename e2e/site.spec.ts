import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { accomplishments } from "../content/accomplishments";
import { experience } from "../content/experience";
import { impact, navLabels } from "../content/intro";
import { site } from "../content/site";
import { writing } from "../content/writing";
import { FOLDED, mosaic, pairs, type CardSize } from "../lib/mosaic";
import { youtubeId } from "../lib/video";

const PIXEL = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

test.beforeEach(async ({ page }) => {
  // Keep tests independent of the remote photo buckets.
  await page.route(/_next\/image\?url=https/, (r) => r.fulfill({ contentType: "image/png", body: PIXEL }));
});

const isMobile = () => test.info().project.name === "mobile";
const scene = (page: Page) => page.locator(".scene");
const live = (page: Page) => expect(scene(page)).toHaveAttribute("data-status", "live", { timeout: 30_000 });

async function openMenu(page: Page) {
  // The header steps aside on the way down and returns on the way up.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (await page.locator(".header").getAttribute("data-away") === "true") {
    await page.evaluate(() => scrollBy({ top: -150, behavior: "instant" }));
    await expect(page.locator(".header")).toHaveAttribute("data-away", "false");
  }
  if (isMobile()) await page.getByRole("button", { name: "Menu" }).click();
  return page.getByRole("navigation", { name: "Main" });
}

test("home shows the role and all content", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page).toHaveTitle(site.title);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(site.name);
  await expect(page.locator("[data-hero]")).toContainText(site.role);
  await expect(page.locator("[data-role]")).toHaveCount(experience.length);
  await expect(page.locator("#accomplishments article")).toHaveCount(accomplishments.length);
  await expect(page.locator("#writing")).toHaveCount(writing.length ? 1 : 0);
  await live(page);
  expect(errors).toEqual([]);
});

test("navigation keeps the same scene and music across pages", async ({ page }) => {
  await page.goto("/");
  await live(page);
  await page.evaluate(() => document.querySelector("canvas")!.setAttribute("data-kept", ""));
  await page.getByRole("button", { name: new RegExp(`^Play ${site.track.title}`) }).first().click();
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")!.paused)).toBe(false);

  await (await openMenu(page)).getByRole("link", { name: "About Me" }).click();
  await expect(page).toHaveURL(/\/background$/);
  await expect(page.locator(".scene-poster")).toHaveAttribute("data-shot", "night");
  await expect(page.locator("canvas[data-kept]")).toHaveCount(1);
  expect(await page.evaluate(() => document.querySelector("audio")!.paused)).toBe(false);

  test.skip(!accomplishments.length);
  await (await openMenu(page)).getByRole("link", { name: navLabels.accomplishments }).click();
  await expect(page).toHaveURL(/\/#accomplishments$/);
  await expect(page.locator("#accomplishments-title")).toBeInViewport();
});

test("a section link works repeatedly and the next page opens at the top", async ({ page }) => {
  test.skip(!accomplishments.length);
  await page.goto("/");
  const go = async () => {
    await (await openMenu(page)).getByRole("link", { name: navLabels.accomplishments }).click();
    await expect(page.locator("#accomplishments-title")).toBeInViewport();
  };
  await go();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator("#accomplishments-title")).not.toBeInViewport();
  await go();
  await (await openMenu(page)).getByRole("link", { name: "About Me" }).click();
  await expect(page).toHaveURL(/\/background$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
  await page.evaluate(() => scrollTo({ top: 1500, behavior: "instant" }));
  await (await openMenu(page)).getByRole("link", { name: "About Me" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
});

test("Back returns to the previous section", async ({ page }) => {
  test.skip(!accomplishments.length || !experience.length);
  await page.goto("/");
  for (const [name, id] of [["Experience", "experience"], [navLabels.accomplishments, "accomplishments"]]) {
    await (await openMenu(page)).getByRole("link", { name }).click();
    await expect(page.locator(`#${id}-title`)).toBeInViewport();
  }
  await page.goBack();
  await expect(page).toHaveURL(/#experience$/);
  await expect(page.locator("#experience-title")).toBeInViewport();
});

test("menus work from the keyboard", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: isMobile() ? "Menu" : "Links" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  if (!isMobile()) {
    await page.keyboard.press("ArrowDown");
    await expect(page.locator(".menu a").first()).toBeFocused();
  }
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("motion can be paused and the choice is remembered", async ({ page }) => {
  await page.goto("/");
  await live(page);
  await openMenu(page);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await page.reload();
  await live(page);
  await openMenu(page);
  await expect(page.getByRole("button", { name: "Play motion" })).toBeVisible();
});

test("reduced motion starts paused", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await live(page);
  await openMenu(page);
  await expect(page.getByRole("button", { name: "Play motion" })).toBeVisible();
});

test("without WebGL the poster stands in", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/");
  await expect(scene(page)).toHaveAttribute("data-status", "fallback");
  const poster = page.locator(".scene-poster");
  await expect(poster).toBeVisible();
  const url = await poster.evaluate((el) => getComputedStyle(el).backgroundImage.slice(5, -2));
  expect((await page.request.get(url)).ok()).toBe(true);
});

test("unknown pages return 404 and fly home without reloading", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const res = await page.goto("/somewhere-else");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Lost in space" })).toBeVisible();
  await live(page);
  await expect(page).toHaveTitle(`Lost in space | ${site.name}`);
  await page.evaluate(() => document.querySelector("canvas")!.setAttribute("data-kept", ""));
  await page.getByRole("link", { name: "Return to Earth" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(".scene-poster")).toHaveAttribute("data-shot", "flight");
  await expect(page.locator("canvas[data-kept]")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("the motion toggle is docked in the header", async ({ page }) => {
  test.skip(isMobile());
  await page.goto("/");
  await live(page);
  await page.locator("header").getByRole("button", { name: "Pause motion" }).click();
  await expect(page.locator("header").getByRole("button", { name: "Play motion" })).toBeVisible();
});

test("the stage follows the role in view", async ({ page }) => {
  test.skip(isMobile() || experience.length < 2);
  await page.goto("/");
  const roles = page.getByRole("navigation", { name: "Roles" }).getByRole("link");
  await roles.nth(1).click();
  await expect(roles.nth(1)).toHaveAttribute("aria-current", "location");
});

test("email can be copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await expect(page.locator("#contact").getByRole("link", { name: site.email })).toBeVisible();
  for (const href of await page.locator('a[href^="mailto:"]').evaluateAll((links) => links.map((a) => a.getAttribute("href")))) {
    expect(href).toBe(`mailto:${site.email}`);
  }
  await page.getByRole("button", { name: "Copy email" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(site.email);
});

test("long descriptions expand on phones", async ({ page }) => {
  test.skip(!isMobile());
  await page.goto("/");
  const more = page.getByRole("button", { name: "Read more" }).first();
  test.skip(!(await more.count()), "No long descriptions");
  await more.click();
  await expect(page.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");
});

for (const path of ["/", "/background", "/somewhere-else"]) {
  test(`${path} is accessible and fits the screen`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
    for (const width of isMobile() ? [320, 390] : [820, 1280, 2560]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  });
}

const highlights = accomplishments.flatMap((c) => c.highlights.map((h) => ({ ...h, card: c })));

test("the impact figure leads to its accomplishment", async ({ page }) => {
  const id = impact.accomplishmentId;
  test.skip(!accomplishments.some((a) => a.id === id) && !highlights.some((h) => h.id === id));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: impact.action }).click();
  const target = page.locator(`#accomplishments #${id}`);
  await expect(target).toBeInViewport();
  await expect(target.locator(".card-stats").first()).toBeInViewport();
});

test("a link to a folded card opens the list and scrolls there", async ({ page }) => {
  test.skip(!isMobile() || accomplishments.length <= FOLDED + 1);
  await page.goto("/");
  const id = await page.locator("[data-fold]").last().getAttribute("id");
  await page.goto("about:blank");
  await page.goto(`/#${id}`);
  await expect(page.locator(`#${id}`)).toBeInViewport();
});

test("figures count up and settle on their value", async ({ page }) => {
  await page.goto("/");
  const figure = page.locator("[data-count]").first();
  test.skip(!(await figure.count()));
  const value = await figure.getAttribute("data-count");
  await expect(page.locator('[data-tile="wait"]').first()).toBeAttached();
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator("xpath=ancestor::*[@data-card]")).toHaveAttribute("data-tile", "in");
  await page.waitForTimeout(400);
  await expect(figure).toHaveText(value!);
});

test("phones fold a long list of highlights", async ({ page }) => {
  test.skip(!isMobile() || accomplishments.length <= FOLDED + 1);
  await page.goto("/");
  const cards = page.locator("#accomplishments article:visible");
  await expect(cards).toHaveCount(FOLDED);
  await page.getByRole("button", { name: `Show ${accomplishments.length - FOLDED} more` }).click();
  await expect(cards).toHaveCount(accomplishments.length);
  await expect(cards.nth(FOLDED).locator("xpath=..")).toHaveAttribute("data-tile", "in");
  const fewer = page.getByRole("button", { name: "Show fewer" });
  await fewer.click();
  await expect(cards).toHaveCount(FOLDED);
  await expect(page.locator(".mosaic-more button")).toBeInViewport();
});

test("a video opens in the shared viewer and pauses the music", async ({ page }) => {
  const entry = highlights.find((h) => h.video && youtubeId(h.video.url));
  test.skip(!entry);
  await page.route(/youtube-nocookie/, (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await page.goto("/");
  await page.getByRole("button", { name: new RegExp(`^Play ${site.track.title}`) }).first().click();
  await expect.poll(() => page.evaluate(() => document.querySelector("audio")!.paused)).toBe(false);
  await expect(page.locator("iframe")).toHaveCount(0);
  const play = page.getByRole("button", { name: `Play video: ${entry!.video!.title}` });
  await play.click();
  const viewer = page.getByRole("dialog", { name: entry!.video!.title });
  await expect(viewer.locator("iframe")).toBeVisible();
  expect(await page.evaluate(() => document.querySelector("audio")!.paused)).toBe(true);
  await viewer.getByRole("button", { name: "Close" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect(play).toBeFocused();
});

test("extra detail opens in the viewer and is accessible", async ({ page }) => {
  const card = accomplishments.find((c) => c.highlights.some((h) => h.more));
  test.skip(!card);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(`#${card!.id} .card-foot button`).click();
  const viewer = page.getByRole("dialog", { name: card!.theme });
  await expect(viewer).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include("dialog[open]").withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0].target}`)).toEqual([]);
  await expect(viewer.getByRole("region")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect.poll(() => page.evaluate(() => !!history.state?.viewer)).toBe(false);
  await page.locator(`#${card!.id} .card-foot button`).click();
  await expect(viewer).toBeVisible();
  await page.goBack();
  await expect(viewer).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
});

test("the mosaic fills its area for any number of cards", () => {
  test.skip(isMobile());
  const sizes: CardSize[] = ["large", "medium", "medium", "small", "large", "small", "medium"];
  for (const n of [1, 5, 7, 11, 16, 24]) {
    const tall = { large: 600, medium: 500, small: 220 };
    const { cells, cols, rows, order } = mosaic(Array.from({ length: n }, (_, i) => {
      const size = sizes[i % sizes.length];
      return { size, min: 340, height: () => tall[size] + (i % 3) * 40 };
    }));
    expect(cells).toHaveLength(n);
    expect([...order].sort((a, b) => a - b)).toEqual(cells.map((_, i) => i));
    const grid = rows.map(() => cols.map(() => 0));
    for (const c of cells) for (let r = c.row; r < c.row + c.rows; r++) for (let k = c.col; k < c.col + c.cols; k++) grid[r][k]++;
    expect(grid.flat().every((v) => v === 1)).toBe(true);
    const halves = pairs(Array.from({ length: n }, (_, i) => sizes[i % sizes.length]));
    expect(halves.reduce((a, c) => a + c.cols * c.rows, 0)).toBe(2 * Math.max(...halves.map((c) => c.row + c.rows)));
  }
});
