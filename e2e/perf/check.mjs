// Load performance check.
//
//   node e2e/perf/check.mjs                     compare ./.next with baseline.json
//   node e2e/perf/check.mjs --reference <dir>   also compare timings side by side with another build
//   node e2e/perf/check.mjs --record            rewrite baseline.json
//
// Transfer sizes and layout shift are stable across machines, so they are held
// to the stored baseline. Timings depend on the machine, so they are only
// enforced against a reference build measured in alternation on the same host.

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const here = path.dirname(fileURLToPath(import.meta.url));
const baselineFile = path.join(here, "baseline.json");
const args = process.argv.slice(2);
const record = args.includes("--record");
const refIndex = args.indexOf("--reference");
const referenceDir = refIndex >= 0 ? path.resolve(args[refIndex + 1]) : null;

const ROUTES = ["/", "/background", "/for-sina"];
const RUNS = 5;
const REFERENCE_COMMIT = "202ea65e2fb3a2b4e5145adb204437a70715c2b0";

// A metric fails only when it exceeds both the ratio and the absolute slack.
const SIZE_LIMITS = {
  scriptKB: { ratio: 1.1, slack: 15 },
  styleKB: { ratio: 1.15, slack: 5 },
  documentKB: { ratio: 1.15, slack: 10 },
  fontKB: { ratio: 1.1, slack: 10 },
  requests: { ratio: 1.2, slack: 5 },
  cls: { ratio: 1, slack: 0.05 },
};
const TIME_LIMITS = {
  fcp: { ratio: 1.2, slack: 150 },
  lcp: { ratio: 1.25, slack: 200 },
  load: { ratio: 1.25, slack: 300 },
  blocking: { ratio: 1.5, slack: 200 },
};

const servers = [];

async function serve(dir, port) {
  const bin = path.join(dir, "node_modules/next/dist/bin/next");
  const child = spawn(process.execPath, [bin, "start", "-p", String(port)], {
    cwd: dir,
    stdio: "ignore",
    env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  });
  servers.push(child);
  const url = `http://localhost:${port}`;
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error(`next start exited in ${dir}`);
    try {
      if ((await fetch(url)).ok) return url;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`next start timed out in ${dir}`);
}

function observe() {
  const m = (window.__perf = { lcp: 0, cls: 0, blocking: 0 });
  const on = (type, fn) => new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true });
  on("largest-contentful-paint", (e) => (m.lcp = e.startTime));
  on("layout-shift", (e) => {
    if (!e.hadRecentInput) m.cls += e.value;
  });
  on("longtask", (e) => (m.blocking += Math.max(0, e.duration - 50)));
}

async function measure(browser, url) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await context.route((u) => u.hostname !== "localhost", (r) => r.abort());
  await context.addInitScript(observe);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 40,
    downloadThroughput: (10 * 1024 * 1024) / 8,
    uploadThroughput: (5 * 1024 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

  const types = new Map();
  const bytes = { Script: 0, Stylesheet: 0, Document: 0, Font: 0 };
  let requests = 0;
  cdp.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
  cdp.on("Network.loadingFinished", (e) => {
    requests++;
    const type = types.get(e.requestId);
    if (type in bytes) bytes[type] += e.encodedDataLength;
  });

  await page.goto(url, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(1500);
  const t = await page.evaluate(() => ({
    ...window.__perf,
    fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0,
    load: performance.getEntriesByType("navigation")[0].loadEventEnd,
  }));
  await context.close();
  const kb = (n) => n / 1024;
  return {
    ...t,
    scriptKB: kb(bytes.Script),
    styleKB: kb(bytes.Stylesheet),
    documentKB: kb(bytes.Document),
    fontKB: kb(bytes.Font),
    requests,
  };
}

function median(samples) {
  const out = {};
  for (const key of [...Object.keys(SIZE_LIMITS), ...Object.keys(TIME_LIMITS)]) {
    const v = samples.map((s) => s[key]).sort((a, b) => a - b)[Math.floor(samples.length / 2)];
    out[key] = key === "cls" ? Math.round(v * 1000) / 1000 : Math.round(v * 10) / 10;
  }
  return out;
}

async function sample(browser, targets, route) {
  const runs = targets.map(() => []);
  for (let i = 0; i < RUNS; i++) {
    const order = targets.map((_, j) => j);
    if (i % 2) order.reverse();
    for (const j of order) runs[j].push(await measure(browser, targets[j] + route));
  }
  return runs.map(median);
}

function regressions(route, limits, before, after) {
  return Object.entries(limits)
    .filter(([k, { ratio, slack }]) => after[k] > before[k] * ratio && after[k] > before[k] + slack)
    .map(([k]) => `${route} ${k}: ${before[k]} -> ${after[k]}`);
}

function report(route, before, after) {
  console.log(`\n${route}`);
  console.table(Object.fromEntries(Object.keys(after).map((k) => [k, { baseline: before[k], current: after[k] }])));
}

async function main() {
  const browser = await chromium.launch();
  try {
    const current = await serve(process.cwd(), 3200);
    const reference = referenceDir ? await serve(referenceDir, 3201) : null;
    const targets = reference ? [current, reference] : [current];
    for (const t of targets) for (const r of ROUTES) await measure(browser, t + r); // warm caches

    if (record) {
      const routes = {};
      for (const r of ROUTES) [routes[r]] = await sample(browser, [current], r);
      fs.writeFileSync(baselineFile, JSON.stringify({ commit: REFERENCE_COMMIT, runs: RUNS, routes }, null, 2) + "\n");
      console.log(JSON.stringify(routes, null, 2));
      return 0;
    }

    const baseline = JSON.parse(fs.readFileSync(baselineFile, "utf8"));
    const failures = [];
    for (const r of ROUTES) {
      const stored = baseline.routes[r];
      let [now, ref] = await sample(browser, targets, r);
      let found = [...regressions(r, SIZE_LIMITS, stored, now), ...(ref ? regressions(r, TIME_LIMITS, ref, now) : [])];
      if (found.length) {
        console.log(`Rechecking ${r} after: ${found.join("; ")}`);
        [now, ref] = await sample(browser, targets, r);
        const again = [...regressions(r, SIZE_LIMITS, stored, now), ...(ref ? regressions(r, TIME_LIMITS, ref, now) : [])];
        const key = (f) => f.split(":")[0];
        found = again.filter((f) => found.some((g) => key(g) === key(f)));
      }
      const before = { ...stored };
      if (ref) for (const k of Object.keys(TIME_LIMITS)) before[k] = ref[k];
      report(r, before, now);
      failures.push(...found);
    }
    if (!reference) console.log("\nTimings are informational. Pass --reference <dir> to enforce them.");
    if (failures.length) {
      console.error(`\nPerformance regressions:\n${failures.join("\n")}`);
      return 1;
    }
    console.log("\nNo performance regressions.");
    return 0;
  } finally {
    await browser.close();
  }
}

let code = 1;
try {
  code = await main();
} finally {
  servers.forEach((s) => s.kill());
}
process.exit(code);
