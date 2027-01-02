import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { accomplishments, desktopLayout } from "../content/accomplishments";
import { experience } from "../content/experience";
import { anchors, impact, navLabels, sections } from "../content/intro";
import { site } from "../content/site";
import { writing } from "../content/writing";
import { plain } from "../lib/highlights";
import { fills, FOLDED, inOrder, mosaic, pairs, sketch, type CardSize } from "../lib/mosaic";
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
  await expect(page.locator(`#${anchors.accomplishments} article`)).toHaveCount(accomplishments.length);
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
  await expect(page).toHaveURL(new RegExp(`/#${anchors.accomplishments}$`));
  await expect(page.locator(`#${anchors.accomplishments}-title`)).toBeInViewport();
});

test("a section link works repeatedly and the next page opens at the top", async ({ page }) => {
  test.skip(!accomplishments.length);
  await page.goto("/");
  const go = async () => {
    await (await openMenu(page)).getByRole("link", { name: navLabels.accomplishments }).click();
    await expect(page.locator(`#${anchors.accomplishments}-title`)).toBeInViewport();
  };
  await go();
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await expect(page.locator(`#${anchors.accomplishments}-title`)).not.toBeInViewport();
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
  for (const [name, id] of [["Experience", "experience"], [navLabels.accomplishments, anchors.accomplishments]]) {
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

test("staged About passages stay reachable, page by keyboard, and hold their place on pause", async ({ page }) => {
  await page.goto("/background");
  await live(page);
  const theater = page.locator(".theater");
  await expect(theater).toHaveAttribute("data-staged", "");
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(await page.locator("main h2").count());
  const shown = page.locator('.passage[data-state="on"]');
  for (const id of ["love-title", "why-title", "roots-title"]) {
    await page.keyboard.press("PageDown");
    await expect(shown).toHaveAttribute("aria-labelledby", id);
    await expect(shown).toHaveCSS("opacity", "1");
  }
  await openMenu(page);
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(theater).not.toHaveAttribute("data-staged");
  await expect(page.locator("#roots-title")).toBeInViewport();
});

test("keyboard paging reaches the end of About", async ({ page }) => {
  await page.goto("/background");
  await live(page);
  await expect(page.locator(".theater")).toHaveAttribute("data-staged", "");
  const left = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight - scrollY);
  await expect(async () => {
    await page.keyboard.press("PageDown");
    expect(await left()).toBeLessThan(2);
  }).toPass({ timeout: 20_000 });
  await page.keyboard.press("PageDown");
  await page.waitForTimeout(500);
  expect(await left()).toBeLessThan(2);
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

test("picking a stop opens that role", async ({ page }) => {
  test.skip(experience.length < 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const stops = page.getByRole("tablist", { name: "Roles" }).getByRole("tab");
  const panel = page.getByRole("tabpanel");
  await expect(stops.last()).toHaveAttribute("aria-selected", "true");
  await stops.first().click();
  await expect(stops.first()).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText(experience[0].company);
  await page.keyboard.press("ArrowRight");
  await expect(stops.nth(1)).toBeFocused();
  await expect(panel).toContainText(experience[1].company);
  await page.getByRole("button", { name: "Earlier role" }).click();
  await expect(panel).toContainText(experience[0].company);
  await expect(page.getByRole("button", { name: "Earlier role" })).toBeDisabled();
});

test("a link to a role opens it", async ({ page }) => {
  test.skip(experience.length < 2);
  await page.goto(`/#${experience[0].id}`);
  await expect(page.getByRole("tabpanel")).toContainText(experience[0].company);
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

test("long descriptions expand", async ({ page }) => {
  const longest = [...experience].sort((a, b) => b.summary.join(" ").length - a.summary.join(" ").length)[0];
  await page.goto(`/#${longest?.id}`);
  if (longest) await expect(page.locator(`#${longest.id}-panel`)).toBeVisible();
  const more = page.getByRole("button", { name: "Read more" }).first();
  test.skip(!(await more.count()), "No long descriptions");
  await more.click();
  await expect(page.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");
});

test("switching roles keeps the section's height on desktop", async ({ page }) => {
  test.skip(isMobile() || experience.length < 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const stops = page.getByRole("tablist", { name: "Roles" }).getByRole("tab");
  await stops.first().click();
  const height = () => page.locator("#experience").evaluate((el) => el.getBoundingClientRect().height);
  const first = await height();
  await stops.last().click();
  expect(await height()).toBe(first);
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

test("the impact figure leads to its story", async ({ page }) => {
  const id = impact.accomplishmentId;
  test.skip(!accomplishments.some((a) => a.id === id) && !highlights.some((h) => h.id === id));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: impact.action }).click();
  const target = page.locator(`#${anchors.accomplishments} #${id}`);
  await expect(target).toBeInViewport();
  await expect(target.locator(".card-title").first()).toBeInViewport();
});

test("a link to a folded card opens the list and scrolls there", async ({ page }) => {
  test.skip(!isMobile() || accomplishments.length <= FOLDED + 1);
  await page.goto("/");
  const id = await page.locator("[data-fold]").last().getAttribute("id");
  await page.goto("about:blank");
  await page.goto(`/#${id}`);
  await expect(page.locator(`#${id}`)).toBeInViewport();
});

test("the stories section carries its title in the heading, navigation, and metadata", async ({ page }) => {
  test.skip(!accomplishments.length);
  await page.goto("/");
  await expect(page.locator(`#${anchors.accomplishments}-title`)).toHaveText(sections.accomplishments.title);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", site.description);
  expect(await page.content()).not.toMatch(/proud of/i);
});

test("Tumalon leads its card and the podcast's story waits in the viewer", async ({ page }) => {
  const card = accomplishments.find((c) => c.id === "entrepreneurship");
  test.skip(!card);
  await openMosaic(page);
  const group = page.locator("#entrepreneurship");
  await expect(group.locator(".card-title")).toContainText("Tumalon");
  await expect(group.locator(".card-text")).toContainText("20K+ Instagram followers");
  const podcast = card!.highlights[1];
  await group.getByRole("button", { name: podcast.title }).click();
  await expect(page.getByRole("dialog", { name: card!.theme }).getByText(plain(podcast.text!))).toBeInViewport();
});

test("cards come into view as the reader scrolls", async ({ page }) => {
  await page.goto("/");
  const card = page.locator('[data-tile="wait"]').first();
  await expect(card).toBeAttached();
  const id = await card.getAttribute("id");
  await page.locator(`#${id}`).scrollIntoViewIfNeeded();
  await expect(page.locator(`#${id}`)).toHaveAttribute("data-tile", "in");
});

test("phones fold a long list of stories", async ({ page }) => {
  test.skip(!isMobile() || accomplishments.length <= FOLDED + 1);
  await page.goto("/");
  const cards = page.locator(`#${anchors.accomplishments} article:visible`);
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
  const play = page.getByRole("button", { name: new RegExp(`^(Play video|Watch the session): ${entry!.video!.title}$`) });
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

const widths = () => (isMobile() ? [320, 360, 390, 430, 600] : [720, 820, 1024, 1100, 1280, 1440, 1920, 2560]);

/** Opens every card and returns their boxes in page order. */
async function openMosaic(page: Page) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const more = page.locator(".mosaic-more button");
  if (await more.isVisible()) await more.click();
  await page.evaluate(() => document.fonts.ready);
}

const boxes = (page: Page) => page.locator("#mosaic [data-card]").evaluateAll((els) => els.map((el) => {
  const { left, top } = el.getBoundingClientRect();
  const card = el.querySelector<HTMLElement>(".card")!;
  return { id: el.id, size: card.dataset.size, left, top, height: card.offsetHeight, area: card.offsetWidth * card.offsetHeight };
}));

async function atWidth(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  return boxes(page);
}

test("Grok Bot 101 is clearly one of the two largest cards wherever cards sit side by side", async ({ page }) => {
  test.skip(isMobile() || accomplishments.find((a) => a.id === "grok-bot-101")?.size !== "large");
  await openMosaic(page);
  for (const width of widths()) {
    const cards = (await atWidth(page, width)).sort((a, b) => b.area - a.area);
    const lead = cards.find((c) => c.id === "grok-bot-101")!;
    expect(cards.slice(0, 2).map((c) => c.id), `top two at ${width}px`).toContain(lead.id);
    for (const c of cards.slice(2)) expect(lead.area / c.area, `against ${c.id} at ${width}px`).toBeGreaterThan(1.15);
    for (const big of cards.filter((c) => c.size === "large")) {
      for (const c of cards.filter((c) => c.size !== "large")) {
        expect(big.area / c.area, `${big.id} against ${c.id} at ${width}px`).toBeGreaterThan(1.15);
        if (width >= 1100) expect(big.height, `${big.id} taller than ${c.id} at ${width}px`).toBeGreaterThan(c.height);
      }
    }
  }
});

test("in a single column large cards keep their natural height and lead with bigger type", async ({ page }) => {
  test.skip(!isMobile());
  await openMosaic(page);
  for (const width of widths()) {
    await atWidth(page, width);
    const { stretched, large, other } = await page.locator("#mosaic").evaluate((grid) => {
      const cards = [...grid.querySelectorAll<HTMLElement>(".card")];
      const biggest = (big: boolean) => Math.max(0, ...cards.filter((c) => (c.dataset.size === "large") === big)
        .flatMap((c) => [...c.querySelectorAll(".card-title")]).map((f) => parseFloat(getComputedStyle(f).fontSize)));
      return { stretched: cards.filter((c) => c.style.getPropertyValue("--floor")).length, large: biggest(true), other: biggest(false) };
    });
    expect(stretched).toBe(0);
    if (large && other) expect(large, `at ${width}px`).toBeGreaterThan(other);
  }
});

test("cards keep their authored order at every width", async ({ page }) => {
  await openMosaic(page);
  for (const width of widths()) {
    const cards = await atWidth(page, width);
    expect(cards.map((c) => c.id)).toEqual(accomplishments.map((a) => a.id));
    cards.slice(1).forEach((c, i) => {
      const prev = cards[i];
      const after = c.top > prev.top + 1 || (Math.abs(c.top - prev.top) <= 1 && c.left > prev.left);
      expect(after, `${c.id} follows ${prev.id} at ${width}px`).toBe(true);
    });
  }
});

test("secondary detail and its links wait in the viewer", async ({ page }) => {
  const card = accomplishments.find((c) => c.highlights.slice(1).some((h) => h.text));
  test.skip(!card);
  const h = card!.highlights.slice(1).find((h) => h.text)!;
  const detail = plain(h.text!);
  await openMosaic(page);
  const group = page.locator(`#${card!.id}`);
  await expect(group.getByText(detail)).toHaveCount(0);
  const line = group.getByRole("button", { name: h.title });
  expect((await line.boundingBox())!.height).toBeGreaterThanOrEqual(40);
  await line.click();
  const viewer = page.getByRole("dialog", { name: card!.theme });
  await expect(viewer.getByText(detail)).toBeVisible();
  for (const l of card!.highlights.slice(1).flatMap((x) => x.link ?? [])) await expect(viewer.locator(`a[href="${l.href}"]`).first()).toBeAttached();
});

test("the viewer opens at the story that was clicked", async ({ page }) => {
  const card = accomplishments.filter((c) => c.highlights.length > 2).sort((a, b) => b.highlights.length - a.highlights.length)[0];
  test.skip(!card);
  await openMosaic(page);
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 600 });
  const last = card!.highlights.length - 1;
  const group = page.locator(`#${card!.id}`);
  const viewer = page.getByRole("dialog", { name: card!.theme });
  const body = viewer.locator(".viewer-body");
  await group.locator(".entry-line").last().click();
  await expect(viewer.locator(`[data-part="${last}"] h4`)).toBeInViewport();
  expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await group.locator(".card-foot button").click();
  await expect(viewer).toBeVisible();
  expect(await body.evaluate((el) => el.scrollTop)).toBe(0);
});

test("the chosen story stays in place while the viewer's images load", async ({ page }) => {
  const cards = accomplishments.filter((c) => c.highlights.length > 2 && c.highlights.slice(0, -1).some((h) => h.more?.images?.length));
  test.skip(!cards.length);
  await openMosaic(page);
  let release = () => {};
  const held = new Promise<void>((r) => { release = r; });
  await page.route((url) => url.pathname.startsWith("/_next/image") || /\.(webp|avif|jpe?g|png)$/.test(url.pathname), async (r) => { await held; await r.continue().catch(() => {}); });
  await page.setViewportSize({ width: page.viewportSize()!.width, height: 844 });
  const card = cards.find((c) => c.id === "community") ?? cards[0];
  const last = card.highlights.length - 1;
  const viewer = page.getByRole("dialog", { name: card.theme });
  const body = viewer.locator(".viewer-body");
  await page.locator(`#${card.id} .entry-line`).last().click();
  await expect(viewer).toBeVisible();
  const measure = () => body.evaluate((el, i) => {
    const part = el.querySelector<HTMLElement>(`[data-part="${i}"]`)!;
    const want = part.offsetTop + parseFloat(getComputedStyle(part).paddingTop) - parseFloat(getComputedStyle(el).paddingTop);
    return { height: el.scrollHeight, off: Math.abs(el.scrollTop - Math.max(0, Math.min(want, el.scrollHeight - el.clientHeight))) };
  }, last);
  const before = await measure();
  release();
  await body.locator("img").evaluateAll((imgs) => Promise.all((imgs as HTMLImageElement[]).map((img) => { img.loading = "eager"; return img.decode().catch(() => {}); })));
  const after = await measure();
  expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(2);
  expect(after.off).toBeLessThanOrEqual(2);
  await expect(viewer.locator(`[data-part="${last}"] h4`)).toBeInViewport();
});

test("the kept part of a cover photo stays in frame and clear of the title", async ({ page }) => {
  const kept = accomplishments.filter((c) => c.highlights[0]?.image?.keep);
  test.skip(!kept.length);
  await openMosaic(page);
  for (const width of widths()) {
    await atWidth(page, width);
    for (const card of kept) {
      const [l, t, r, b] = card.highlights[0].image!.keep!.map((v) => v / 100);
      const gaps = await page.locator(`#${card.id}`).evaluate((el, [l, t, r, b]) => {
        const frame = el.querySelector(".cover-art")!.getBoundingClientRect();
        const photo = el.querySelector(".cover-art img")!.getBoundingClientRect();
        const title = el.querySelector(".cover-copy .card-title")?.getBoundingClientRect();
        return {
          left: photo.left + l * photo.width - frame.left,
          top: photo.top + t * photo.height - frame.top,
          right: frame.right - (photo.left + r * photo.width),
          bottom: (title?.top ?? frame.bottom) - (photo.top + b * photo.height),
          // The photo still fills the frame.
          fill: Math.min(frame.left - photo.left, photo.right - frame.right, frame.top - photo.top, title ? 0 : photo.bottom - frame.bottom),
        };
      }, [l, t, r, b]);
      for (const [side, gap] of Object.entries(gaps)) expect(gap, `${card.id} ${side} at ${width}px`).toBeGreaterThanOrEqual(-1);
    }
  }
});

test("card contents fit and covers keep their height", async ({ page }) => {
  await openMosaic(page);
  for (const width of isMobile() ? [320, 390] : [820, 1100, 1440]) {
    await atWidth(page, width);
    const problems = await page.locator("#mosaic").evaluate((grid, phone) => {
      const found: string[] = [];
      for (const card of grid.querySelectorAll<HTMLElement>(".card")) {
        const id = card.parentElement!.id, edge = card.getBoundingClientRect();
        for (const el of card.querySelectorAll<HTMLElement>(".entry, .entry-line, .card-text, .card-title, .play-badge")) {
          const r = el.getBoundingClientRect();
          if (r.right > edge.right + 1 || r.left < edge.left - 1 || el.scrollWidth > el.clientWidth + 1) found.push(`${id}: ${el.className} overflows`);
        }
        if (card.textContent!.includes("**")) found.push(`${id}: stray markup`);
        const cover = card.querySelector<HTMLElement>('.cover:is([data-kind="photo"], [data-kind="artwork"])');
        if (phone && cover && cover.offsetHeight < 150) found.push(`${id}: cover is ${cover.offsetHeight}px`);
      }
      return found;
    }, isMobile());
    expect(problems, `at ${width}px`).toEqual([]);
  }
});

test("a video's caption opens the video", async ({ page }) => {
  const card = accomplishments.find((c) => c.highlights[0]?.video && youtubeId(c.highlights[0].video.url) && !c.highlights[0].title.includes(c.highlights[0].video.title));
  test.skip(!card);
  await page.route(/youtube-nocookie/, (r) => r.fulfill({ contentType: "text/html", body: "" }));
  await openMosaic(page);
  const caption = page.locator(`#${card!.id} .card-caption`);
  test.skip(!(await caption.count()));
  await caption.click();
  await expect(page.getByRole("dialog", { name: card!.highlights[0].video!.title }).locator("iframe")).toBeVisible();
});

test("the mosaic fills its area in order for any number of cards", () => {
  test.skip(isMobile());
  // The hand-drawn layout covers exactly the cards on the page.
  const own = sketch(desktopLayout, accomplishments.map((a) => a.id));
  expect(own).not.toBeNull();
  expect(mosaic(accomplishments, desktopLayout)).toEqual(own);
  const sizes: CardSize[] = ["large", "medium", "medium", "small", "large", "small", "medium", "large", "large", "large", "small", "small"];
  for (const n of [1, 5, 7, 11, 16, 24]) {
    const list = Array.from({ length: n }, (_, i) => sizes[i % sizes.length]);
    const cards = list.map((size, i) => ({ id: `c${i}`, size }));
    for (const plan of [mosaic(cards), mosaic(cards, desktopLayout)]) {
      expect(plan.cells).toHaveLength(n);
      expect(fills(plan)).toBe(true);
      expect(inOrder(plan.cells)).toBe(true);
    }
    const halves = pairs(list);
    expect(fills({ cells: halves, cols: 2 })).toBe(true);
    expect(inOrder(halves)).toBe(true);
  }
  expect(pairs(["medium", "small"]).map((c) => c.cols)).toEqual([1, 1]);
  const key = { a: "one", b: "two", c: "three" };
  const drawn = sketch({ key, grid: ["a a b", "a a c"] }, ["two", "one", "three"]);
  expect(drawn?.cells[1]).toEqual({ col: 0, row: 0, cols: 2, rows: 2 });
  expect(sketch({ key, grid: ["a b", "b a"] }, ["one", "two"])).toBeNull();
  expect(sketch({ key, grid: ["a x"] }, ["one", "two"])).toBeNull();
  const two = [{ id: "one", size: "large" as const }, { id: "two", size: "medium" as const }];
  expect(mosaic(two, { key, grid: ["a a b"] }).cols).toBe(3);
  expect(mosaic(two, { key, grid: ["b a"] })).toEqual(mosaic(two));
  expect(mosaic([...two].reverse(), { key, grid: ["a a b"] })).toEqual(mosaic([...two].reverse()));
});
