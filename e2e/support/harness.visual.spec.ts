import { expect, settle, snap, test } from "./harness";

// Self-check for the harness and the pinned capture environment.
test("harness freezes time and captures the 404 page", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  expect(await page.evaluate(() => new Date().getUTCFullYear())).toBe(2026);
  await settle(page);
  await snap(page, "not-found");
});
