import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { accomplishments } from "../content/accomplishments";
import { experience } from "../content/experience";
import { impact, navLabels } from "../content/intro";
import { site } from "../content/site";
import { writing } from "../content/writing";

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

test("the letter is quiet and unindexed", async ({ page }) => {
  await page.goto("/for-sina");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('meta[property="og:image"], meta[name="twitter:image"]')).toHaveCount(0);
  await expect(page.locator("header, canvas, .telemetry")).toHaveCount(0);
  await page.goto("/");
  await expect(page.locator('a[href="/for-sina"]')).toHaveCount(0);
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

for (const path of ["/", "/background", "/for-sina", "/somewhere-else"]) {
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

test("the impact figure leads to its accomplishment", async ({ page }) => {
  test.skip(!accomplishments.some((a) => a.id === impact.accomplishmentId));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: impact.action }).click();
  await expect(page.locator(`#accomplishments #${impact.accomplishmentId}`)).toBeInViewport();
});

test("figures count up and settle on their value", async ({ page }) => {
  const value = accomplishments.find((a) => a.stats?.length)?.stats?.[0].value;
  test.skip(!value);
  await page.goto("/");
  const figure = page.locator("[data-count]").first();
  await expect(page.locator('[data-tile="wait"]').first()).toBeAttached();
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator("xpath=ancestor::li")).toHaveAttribute("data-tile", "in");
  await page.waitForTimeout(400);
  await expect(figure).toHaveText(value!);
});

test("phones fold a long list of highlights", async ({ page }) => {
  test.skip(!isMobile() || accomplishments.length <= 5);
  await page.goto("/");
  const tiles = page.locator("#accomplishments article:visible");
  await expect(tiles).toHaveCount(4);
  await page.getByRole("button", { name: `Show ${accomplishments.length - 4} more` }).click();
  await expect(tiles).toHaveCount(accomplishments.length);
});

test("an embedded video loads only when played", async ({ page }) => {
  const entry = accomplishments.find((a) => a.video?.embed);
  test.skip(!entry);
  await page.route(/youtube-nocookie/, (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await page.goto(`/#${entry!.id}`);
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: `Play video: ${entry!.title}` }).click();
  await expect(page.locator(`#${entry!.id} iframe`)).toBeVisible();
});
