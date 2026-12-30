// Records short videos of the main flows against a running production server.
// Usage: node e2e/recordings/record.mjs <baseUrl> [outDir]
// Converts to mp4 when ffmpeg is installed, otherwise keeps webm.
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const baseURL = process.argv[2] ?? "http://localhost:3100";
const outDir = path.resolve(process.argv[3] ?? path.dirname(fileURLToPath(import.meta.url)));
const desktop = { width: 1280, height: 800 };
const mobile = { width: 390, height: 844 };

async function scrollThrough(page, ms) {
  await page.evaluate(
    (ms) =>
      new Promise((done) => {
        const start = performance.now();
        const from = window.scrollY;
        const to = document.documentElement.scrollHeight - window.innerHeight;
        const tick = (now) => {
          const p = Math.min(1, (now - start) / ms);
          window.scrollTo({ top: from + (to - from) * p, behavior: "instant" });
          if (p < 1) requestAnimationFrame(tick);
          else done();
        };
        requestAnimationFrame(tick);
      }),
    ms,
  );
}

const flows = {
  "home-desktop": [desktop, async (page) => {
    await page.goto("/");
    await page.waitForTimeout(5000);
    await page.mouse.move(640, 400, { steps: 20 });
    await scrollThrough(page, 10000);
    await page.waitForTimeout(800);
  }],
  "home-interactions": [desktop, async (page) => {
    await page.goto("/");
    await page.getByText("Links", { exact: true }).hover();
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: /Rich Girl/ }).first().click();
    await page.waitForTimeout(1500);
    await page.getByText("84,000 meals").scrollIntoViewIfNeeded();
    await page.getByText("84,000 meals").hover();
    await page.waitForTimeout(1200);
    const card = page.getByRole("link", { name: "Visit Website" }).last();
    await card.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    await card.hover();
    await page.waitForTimeout(1500);
  }],
  "about-desktop": [desktop, async (page) => {
    await page.goto("/for-sina");
    await page.getByRole("link", { name: "About Me" }).click();
    await page.waitForURL("**/background");
    await page.waitForTimeout(2500);
    await scrollThrough(page, 9000);
    await page.waitForTimeout(800);
  }],
  "home-mobile": [mobile, async (page) => {
    await page.goto("/");
    await page.waitForTimeout(3000);
    await scrollThrough(page, 10000);
    await page.waitForTimeout(800);
  }],
};

const hasFfmpeg = spawnSync("ffmpeg", ["-version"]).status === 0;
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
await Promise.all(
  Object.entries(flows).map(async ([name, [viewport, flow]]) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rec-"));
    const context = await browser.newContext({ baseURL, viewport, colorScheme: "dark", recordVideo: { dir: tmp, size: viewport } });
    const page = await context.newPage();
    await flow(page);
    const video = await page.video().path();
    await context.close();
    if (hasFfmpeg) {
      execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", video, "-c:v", "libx264", "-crf", "30", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(outDir, `${name}.mp4`)]);
    } else {
      fs.copyFileSync(video, path.join(outDir, `${name}.webm`));
    }
    fs.rmSync(tmp, { recursive: true });
    console.log(`recorded ${name}`);
  }),
);
await browser.close();
