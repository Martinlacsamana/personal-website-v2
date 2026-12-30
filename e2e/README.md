# Baseline test suite

End-to-end tests and visual baselines that lock the site's look and behavior. Everything runs against a production build.

## Commands

```bash
npm ci
npx playwright install chromium   # only for runs outside Docker
npm run test:e2e                  # all specs on the host
npm run test:docker               # all specs in the pinned Playwright image
```

Extra arguments go to Playwright, for example `npm run test:e2e -- e2e/home --project=desktop`.

| Variable | Effect |
| --- | --- |
| `E2E_BASE_URL=http://localhost:3100` | Test an already running server (host runs only). |
| `E2E_SKIP_BUILD=1` | Reuse the existing `.next` build. |
| `UPDATE_BASELINE=1` | Write missing baselines. Without it a missing baseline fails. |

`npm run build:e2e` makes the production build the suite uses. It pins the date so the prerendered footer year matches the test clock.

## Docker

Run visual comparisons through `npm run test:docker`. It uses the same pinned Playwright image as CI (`support/docker.sh`), and host captures can differ slightly. Run `npm ci` on the host first; the container reuses `node_modules`.

On a fresh Ubuntu VM without Docker:

```bash
sudo apt-get update -qq && sudo apt-get install -y -qq docker.io
sudo service docker start
sudo chmod 666 /var/run/docker.sock   # lets the current user run docker without sudo
docker pull "$(sed -n 's/^IMAGE="\(.*\)"/\1/p' e2e/support/docker.sh)"
```

If `service docker start` doesn't bring it up, start the daemon with `sudo dockerd > /tmp/dockerd.log 2>&1 &`.

## Layout

```
e2e/
  ROUTES.md            index of routes and area maps
  perf/                load performance baseline and check
  recordings/          videos of the main flows
  support/             shared harness, network stubs, image fixtures
  baseline/<area>/<project>/<name>.webp
  <area>/map.md
  <area>/*.e2e.spec.ts
  <area>/*.visual.spec.ts
  <area>/*.motion.spec.ts
```

Every spec runs in three projects: `mobile` 390x844, `tablet` 820x1180, `desktop` 1440x900. All three use a mouse pointer, so hover works everywhere. Skip a project with `test.skip(({ viewport }) => viewport!.width < 768, 'desktop only')`.

## Harness

Import from `../support/harness`.

- `test`, `expect`: Playwright with a controlled clock (2026-07-01), seeded `Math.random`, and stubbed external network. Known external images come from `support/fixtures/`, unknown ones get a generated placeholder, and external links open a stub page. Optimized local images come from `support/fixtures/local/`, recorded with the Next.js 14 encoder the baseline used.
- `settle(page)`: waits for fonts and images and plays entrance animations to the end. The first call on a page scrolls through it to trigger scroll reveals and then restores the scroll position. Later calls stay in place.
- `snap(page, name, target?)`: compares the full page, or one locator, with the baseline. Calls `settle` if needed and lets in-flight transitions finish. Names must be unique within an area.
- `snapViewport(page, name)`: same as `snap` for the visible viewport only. Prefer it for hover states and fixed or sticky elements, which a full-page capture repositions when the page is scrolled.
- `snapAt(page, name, ms, target?)`: compares the viewport, or one locator, `ms` milliseconds after the time origin.
- `markTime(page)`: resets that origin to now.
- `advance(page, ms)`: moves the clock forward without capturing.

### Clock modes

`*.e2e.spec.ts` files run in `live` mode: the date is fixed and timers run normally. Call `settle(page)` to skip the 12 second typewriter intro.

`*.visual.spec.ts` and `*.motion.spec.ts` files run in `frozen` mode: timers, animation frames, CSS animations, transitions and Web Animations move only when the harness advances them, and smooth scrolling is instant. `page.goto` waits until the page has hydrated. Override with `test.use({ clockMode: 'frozen' })`.

In frozen mode, client-side navigation and other timer-driven reactions may need `advance(page, 500)` before they happen.

### Visual states

```ts
test('links menu', async ({ page }) => {
  await page.goto('/');
  await settle(page); // before interacting, so the scroll sweep doesn't undo it
  await page.getByText('Links').hover();
  await snapViewport(page, 'links-menu');
});
```

### Motion frames

The origin for `snapAt` is page load, the end of the last `settle` or `snap`, or the last `markTime`. Use increasing `ms` values from one origin.

```ts
test('intro', async ({ page }) => {
  await page.goto('/background');
  await snapAt(page, 'intro-400', 400);
  await snapAt(page, 'intro-800', 800);
});

test('hover transition', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  await markTime(page);
  await page.getByText('84,000 meals').hover();
  await snapAt(page, 'meals-hover-150', 150);
});
```

## Tolerance

Defined once in `support/constants.ts`: per-pixel `threshold` 0.02 and at most 200 differing pixels per capture. This catches a one-step shift in the Tailwind palette or a 10% opacity change, and ignores 1/255 rounding differences.

## Other checks

- `npm run lint`, `npm run typecheck`, `npm run build`.
- `npm run test:perf` compares transfer sizes and layout shift with `perf/baseline.json`. Add `-- --reference <dir>` (another checkout with a production build) to also enforce load timings, measured in alternation on the same machine. CI uses the pre-refactor commit as the reference. The `scriptKB` values were re-measured after the upgrade to Next.js 16 and React 19.
- `node e2e/recordings/record.mjs http://localhost:3100 <outDir>` records the main flows. The baseline recordings are in `recordings/`.
- `node e2e/support/guard.mjs <base> <head>` fails if a change touches `e2e/`, the Playwright config, CI workflows, or the check scripts. CI runs it on PRs into `refactor/migration`, except the PR that introduced the baseline.

## Color scheme

Specs run with `prefers-color-scheme: dark` unless they opt out with `test.use({ colorScheme: 'light' })` or `page.emulateMedia()`. Each area captures its routes in both schemes.

## Independence from source layout

Specs reach the app only through the browser. They must not import app source or refer to source paths or component names.
