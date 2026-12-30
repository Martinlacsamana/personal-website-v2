// Checks the production build against a fixed budget. Run `npm run build` first.
// Sizes and layout shift are stable across machines. Timings get generous limits
// because CI renders WebGL in software.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { chromium } from "@playwright/test";

const BUDGET = { scriptKB: 220, styleKB: 20, documentKB: 40, fontKB: 300, imageKB: 400, cls: 0.05, lcp: 4000 };
// The desktop run asks for the large textures a real GPU gets.
const RUNS = [
  { name: "phone", viewport: { width: 390, height: 844 }, query: "", sceneKB: 800 },
  { name: "desktop", viewport: { width: 1440, height: 900 }, query: "?textures=large", sceneKB: 1600 },
];
const SCENE_TOTAL_KB = 3000;
const PORT = 3101;
const base = `http://localhost:${PORT}`;

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { stdio: "ignore" });
const failures = [];
const check = (where, key, value, max) => { if (value > max) failures.push(`${where}: ${key} ${value} > ${max}`); };

try {
  for (let i = 0; ; i++) {
    if (await fetch(base).then((r) => r.ok, () => false)) break;
    if (i > 100) throw new Error("Server did not start");
    await new Promise((r) => setTimeout(r, 200));
  }
  const total = fs.readdirSync("public/scene").reduce((n, f) => n + fs.statSync(`public/scene/${f}`).size, 0) / 1024;
  check("public/scene", "totalKB", Math.round(total), SCENE_TOTAL_KB);

  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  const rows = [];
  for (const run of RUNS) for (const route of ["/", "/background"]) {
    const path = `${route} (${run.name})`;
    const page = await browser.newPage({ viewport: run.viewport });
    await page.route(/_next\/image\?url=https/, (r) => r.abort());
    await page.addInitScript(() => {
      window.vitals = { lcp: 0, cls: 0 };
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.vitals.lcp = e.startTime))).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.vitals.cls += e.value; })).observe({ type: "layout-shift", buffered: true });
    });
    const bytes = { scriptKB: 0, styleKB: 0, documentKB: 0, fontKB: 0, imageKB: 0, sceneKB: 0 };
    const kinds = { script: "scriptKB", stylesheet: "styleKB", document: "documentKB", font: "fontKB", image: "imageKB" };
    const pending = [];
    page.on("requestfinished", (req) => {
      const key = req.url().includes("/scene/") ? "sceneKB" : kinds[req.resourceType()];
      if (key) pending.push(req.sizes().then((s) => (bytes[key] += s.responseBodySize / 1024)));
    });
    await page.goto(base + route + run.query);
    await page.waitForSelector(".scene[data-status=live]", { state: "attached", timeout: 60_000 });
    await page.waitForLoadState("networkidle");
    await Promise.all(pending);
    const v = await page.evaluate(() => window.vitals);
    const row = { ...Object.fromEntries(Object.entries(bytes).map(([k, n]) => [k, Math.round(n)])), cls: +v.cls.toFixed(3), lcp: Math.round(v.lcp) };
    for (const [k, max] of Object.entries({ ...BUDGET, sceneKB: run.sceneKB })) check(path, k, row[k], max);
    rows.push({ path, ...row });
    await page.close();
  }
  await browser.close();
  console.table(rows);
  console.log(`Scene assets on disk: ${Math.round(total)} KB`);
} finally {
  server.kill();
}
if (failures.length) {
  console.error(`Over budget:\n${failures.join("\n")}`);
  process.exit(1);
}
