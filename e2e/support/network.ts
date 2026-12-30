import fs from "node:fs";
import path from "node:path";
import type { BrowserContext, Route } from "@playwright/test";
import fixtures from "./fixtures/index.json";

/** Copies of the site's external images, recorded once so tests never hit the network. */
const FIXTURES = new Map(
  Object.entries(fixtures).map(([url, file]) => [new URL(url).href, fs.readFileSync(path.join(__dirname, "fixtures", file))]),
);

/**
 * Local images as Next.js 14's Squoosh encoder produced them for the baseline, keyed by
 * "<file>-<width>". Next.js 16 encodes with sharp, which shifts pixels past the tolerance.
 */
const LOCAL_DIR = path.join(__dirname, "fixtures", "local");
const LOCAL_FIXTURES = new Map(
  fs.readdirSync(LOCAL_DIR).map((file) => [file.replace(/\.webp$/, ""), fs.readFileSync(path.join(LOCAL_DIR, file))]),
);

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

function isExternal(url: URL) {
  return url.protocol.startsWith("http") && !LOCAL_HOSTS.has(url.hostname);
}

/** Returns the external source of an image request, unwrapping optimizer URLs such as /_next/image. */
function externalImageSource(url: URL): string | null {
  if (isExternal(url)) return url.href;
  for (const value of Array.from(url.searchParams.values())) {
    if (/^https?:\/\//.test(value)) {
      try {
        const inner = new URL(value);
        if (isExternal(inner)) return inner.href;
      } catch {
        // Not a URL.
      }
    }
  }
  return null;
}

function localImageFixture(url: URL): Buffer | undefined {
  if (isExternal(url) || url.pathname !== "/_next/image") return undefined;
  const source = url.searchParams.get("url") ?? "";
  return LOCAL_FIXTURES.get(`${source.slice(1)}-${url.searchParams.get("w")}`);
}

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
}

/** Placeholder for any external image without a fixture. Its colors depend only on the URL. */
function placeholder(source: string) {
  const h = hash(source);
  const a = `hsl(${h % 360} 45% 35%)`;
  const b = `hsl(${(h >>> 9) % 360} 55% 60%)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
<rect width="800" height="600" fill="${a}"/>
<rect x="0" y="0" width="400" height="300" fill="${b}" opacity="0.6"/>
<rect x="400" y="300" width="400" height="300" fill="${b}" opacity="0.6"/>
<circle cx="400" cy="300" r="140" fill="none" stroke="#fff" stroke-width="16"/>
<rect x="8" y="8" width="784" height="584" fill="none" stroke="#fff" stroke-width="16"/>
</svg>`;
}

async function handle(route: Route) {
  const request = route.request();
  const url = new URL(request.url());
  const type = request.resourceType();
  const local = localImageFixture(url);
  if (local) return route.fulfill({ contentType: "image/webp", body: local });

  const source = externalImageSource(url);

  if (source && (type === "image" || !isExternal(url))) {
    const fixture = FIXTURES.get(source);
    if (fixture) return route.fulfill({ contentType: "image/webp", body: fixture });
    return route.fulfill({ contentType: "image/svg+xml", body: placeholder(source) });
  }
  if (!isExternal(url)) return route.fallback();
  if (type === "document") {
    return route.fulfill({
      contentType: "text/html",
      body: "<!doctype html><title>External page</title><h1>External page</h1>",
    });
  }
  return route.abort();
}

export async function stubExternalNetwork(context: BrowserContext) {
  await context.route(
    (url) => isExternal(url) || externalImageSource(url) !== null || localImageFixture(url) !== undefined,
    handle,
  );
}
