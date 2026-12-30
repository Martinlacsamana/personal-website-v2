// Regenerates the scene posters and the link preview image from a running site.
//   npm run build && npm start
//   npm run capture            (or BASE_URL=http://localhost:4000 npm run capture)
import fs from "node:fs";
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = { flight: "/", night: "/background", lost: "/lost-in-space" };
const SIZES = { "": [1600, 1000], "-tall": [540, 1170] };

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"] });

async function shoot(path, [width, height], css, type) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(`${base}${path}?quality=3`);
  await page.addStyleTag({ content: `nextjs-portal, header, .telemetry { display: none !important } ${css}` });
  await page.waitForSelector(".scene[data-status=live]", { state: "attached", timeout: 60_000 });
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  const png = (await page.screenshot()).toString("base64");
  const data = await page.evaluate(async ([src, mime]) => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const c = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height });
    c.getContext("2d").drawImage(img, 0, 0);
    return c.toDataURL(mime, 0.82).split(",")[1];
  }, [png, type]);
  await context.close();
  return Buffer.from(data, "base64");
}

for (const [shot, path] of Object.entries(SHOTS)) {
  for (const [suffix, size] of Object.entries(SIZES)) {
    const file = `public/scene/poster-${shot}${suffix}.webp`;
    fs.writeFileSync(file, await shoot(path, size, "main { visibility: hidden }", "image/webp"));
    console.log(file);
  }
}
fs.writeFileSync("public/og.jpg", await shoot("/", [1200, 630], ".hero-meta a, .portrait-glow { display: none } .hero-copy { grid-template-columns: auto; --name: 5.5rem } .hero-copy > * { grid-column: 1 !important } .hero-meta p { font-size: 1.75rem }", "image/jpeg"));
console.log("public/og.jpg");
await browser.close();
