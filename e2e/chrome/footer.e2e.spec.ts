import { expect, test } from "../support/harness";
import { EMAIL, NOT_FOUND, expectNewTab, footer } from "./helpers";

test("footer shows the logo, contact links, and credits", async ({ page }) => {
  await page.goto(NOT_FOUND);
  const f = footer(page);
  await f.scrollIntoViewIfNeeded();

  await expect(f.getByRole("img", { name: "Mar logo" })).toBeVisible();
  await expect(f.getByText("© 2026 Martin Lacsamana. All rights reserved.")).toBeVisible();
  await expect(f.getByText("Built using NextJS & TypeScript. No templates were harmed in the making.")).toBeVisible();

  const linkedin = f.getByRole("link", { name: "LinkedIn" });
  await expect(f.getByRole("link", { name: "Gmail" })).toHaveAttribute("href", EMAIL);
  await expect(f.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/Martinlacsamana");
  await expectNewTab(page, () => linkedin.click(), "https://linkedin.com/in/martin-lacsamana");
  await expect(page).toHaveURL(NOT_FOUND);
});
