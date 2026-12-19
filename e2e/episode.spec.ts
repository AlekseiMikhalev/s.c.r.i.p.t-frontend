import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

const EPISODE = '/shows/la-nueva-vida/episodes/s1e2';

test.describe('episode', () => {
  test('character → briefing → player with word lookup', async ({ page }) => {
    await page.goto(`${EPISODE}/character`);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Choose your character' }),
    ).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Continue as Alba' }).click();

    await expect(page).toHaveURL(new RegExp(`${EPISODE}/briefing$`));
    await expectAccessible(page);
    await page.getByRole('link', { name: /Start Episode 2|Continue Episode 2/ }).click();

    await expect(page).toHaveURL(new RegExp(`${EPISODE}/watch$`));
    await page.getByRole('slider', { name: 'Playback position' }).fill('17');
    await page.getByRole('button', { name: 'alegra' }).click();
    await expect(page.getByRole('dialog', { name: 'alegra' })).toBeFocused();
    await expectAccessible(page);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'alegra' })).toBeFocused();
  });

  test('watch → practice → decide → recap', async ({ page }) => {
    await page.goto(`${EPISODE}/watch`);
    await page.getByRole('slider', { name: 'Playback position' }).fill('2640');
    await page.getByRole('button', { name: 'Continue to practice' }).click();

    await expect(page).toHaveURL(new RegExp(`${EPISODE}/practice$`));
    await expectAccessible(page);
    await page.getByRole('button', { name: /Me gusta viajar\./ }).click();
    await expect(page.getByText('Great!')).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Skip speaking' }).click();
    await page.getByRole('button', { name: 'Skip speaking' }).click();

    await expect(page).toHaveURL(new RegExp(`${EPISODE}/decide$`));
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Confirm choice' }).click();

    await expect(page).toHaveURL(new RegExp(`${EPISODE}/recap$`));
    await expect(page.getByRole('heading', { level: 1, name: 'Episode complete!' })).toBeVisible();
    await expectAccessible(page);
    await expect(page.getByRole('link', { name: 'Recap, done' })).toBeVisible();
  });
});
