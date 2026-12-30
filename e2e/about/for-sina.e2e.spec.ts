import { expect, test } from '../support/harness';
import { box } from './helpers';

const openings = [
  'I hoped to grow with you',
  "I know I'm naturally biased",
  'Now, it may feel utterly terrifying',
  'I was terrified for most of my tenure.',
  "And so the reason I'm confident in you…",
  'With that being said, I promise it will get easier',
  "(Unofficially) It's been a pleasure to be your manager.",
];

test('shows the letter from greeting to signature', async ({ page }) => {
  const response = await page.goto('/for-sina');
  expect(response?.status()).toBe(200);

  const greeting = page.getByText('Sina,', { exact: true });
  const signature = page.getByText(/^— /);
  await expect(greeting).toBeInViewport();

  let previous = (await box(greeting)).y;
  for (const opening of openings) {
    const paragraph = page.getByText(opening);
    await expect(paragraph).toBeVisible();
    const { y } = await box(paragraph);
    expect(y).toBeGreaterThan(previous);
    previous = y;
  }
  expect((await box(signature)).y).toBeGreaterThan(previous);
  await expect(page.getByText('Take care of our platform for me.')).toBeVisible();

  await signature.scrollIntoViewIfNeeded();
  await expect(signature).toBeInViewport();
});
