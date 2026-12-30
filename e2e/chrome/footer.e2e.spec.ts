import { expect, test } from '../support/harness';
import { EMAIL, NOT_FOUND, footer, openInNewTab, stubExternal } from './helpers';

test('footer shows the logo, contact links, and credits', async ({ page }) => {
  await stubExternal(page);
  await page.goto(NOT_FOUND);
  const f = footer(page);
  await f.scrollIntoViewIfNeeded();

  await expect(f.getByRole('img', { name: 'Mar logo' })).toBeVisible();
  await expect(f.getByText(/© \d{4} Martin Lacsamana\. All rights reserved\./)).toBeVisible();
  await expect(f.getByText('Built using NextJS & TypeScript. No templates were harmed in the making.')).toBeVisible();

  await expect(f.getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', 'https://linkedin.com/in/martin-lacsamana');
  await expect(f.getByRole('link', { name: 'Gmail' })).toHaveAttribute('href', EMAIL);
  expect(await openInNewTab(page, f.getByRole('link', { name: 'GitHub' }))).toBe('https://github.com/Martinlacsamana');
  await expect(page).toHaveURL(NOT_FOUND);
});
