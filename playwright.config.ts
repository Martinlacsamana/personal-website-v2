import { defineConfig } from "@playwright/test";
import { PORT, TOLERANCE, VIEWPORTS } from "./e2e/support/constants";

const external = process.env.E2E_BASE_URL;
const baseURL = external ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 90_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  // Baselines are only written on request, so a missing one fails the run.
  updateSnapshots: process.env.UPDATE_BASELINE ? "missing" : "none",
  snapshotPathTemplate: "e2e/baseline/{testFileDir}/{projectName}/{arg}{ext}",
  expect: {
    timeout: 15_000,
    toHaveScreenshot: { ...TOLERANCE },
  },
  use: {
    baseURL,
    browserName: "chromium",
    deviceScaleFactor: 1,
    colorScheme: "dark",
    locale: "en-US",
    timezoneId: "America/New_York",
    serviceWorkers: "block",
    trace: "retain-on-failure",
    launchOptions: {
      // Keep text and image rasterization identical across runs and machines.
      args: [
        "--font-render-hinting=none",
        "--disable-lcd-text",
        "--force-color-profile=srgb",
        "--disable-partial-raster",
        "--disable-checker-imaging",
        "--num-raster-threads=1",
      ],
    },
  },
  projects: Object.entries(VIEWPORTS).map(([name, viewport]) => ({ name, use: { viewport } })),
  webServer: external
    ? undefined
    : {
        command: `${process.env.E2E_SKIP_BUILD ? "" : "npm run build:e2e && "}npx next start -p ${PORT}`,
        url: baseURL,
        timeout: 240_000,
        reuseExistingServer: false,
        env: { NEXT_TELEMETRY_DISABLED: "1" },
      },
});
