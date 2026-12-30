import { expect, test } from '../support/harness';
import { NOT_FOUND, audio, expectInitialNav, expectPillNav, expectPlaying, player, scrollTo } from './helpers';

test.beforeEach(async ({ page }) => {
  await page.goto(NOT_FOUND);
  await expectInitialNav(page);
});

test('plays, pauses, and resumes the song', async ({ page }) => {
  const control = await player(page);
  await expect(control).toContainText('Rich Girl');
  await expect(control).toContainText('Hall & Oates');
  await expect(control.getByRole('img', { name: /rich girl/i })).toBeVisible();
  expect(await audio(page)).toMatchObject({ paused: true, time: 0 });
  expect((await audio(page)).src).toMatch(/\/song\.mp3$/);

  await control.click();
  await expectPlaying(page, true);
  await expect.poll(async () => (await audio(page)).time).toBeGreaterThan(0.3);

  await control.click();
  await expectPlaying(page, false);
  const pausedAt = (await audio(page)).time;

  await control.click();
  await expectPlaying(page, true);
  expect((await audio(page)).time).toBeGreaterThanOrEqual(pausedAt);
});

test('toggles from the keyboard and keeps playing across scroll', async ({ page }) => {
  const control = await player(page);
  await control.focus();
  await page.keyboard.press('Enter');
  await expectPlaying(page, true);
  await page.keyboard.press('Space');
  await expectPlaying(page, false);
  await page.keyboard.press('Space');
  await expectPlaying(page, true);

  await scrollTo(page, 300);
  await expectPillNav(page);
  expect((await audio(page)).paused).toBe(false);
  await (await player(page)).click();
  await expectPlaying(page, false);
});

test('loops when the song ends', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Covered once, on desktop');
  await (await player(page)).click();
  await expectPlaying(page, true);
  await expect.poll(async () => (await audio(page)).duration).toBeGreaterThan(10);
  await page.evaluate(() => {
    const el = document.querySelector('audio')!;
    el.currentTime = el.duration - 0.3;
  });
  await expect.poll(async () => (await audio(page)).time, { timeout: 10_000 }).toBeLessThan(10);
  await expectPlaying(page, true);
});
