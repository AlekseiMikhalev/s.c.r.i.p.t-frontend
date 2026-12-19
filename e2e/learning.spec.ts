import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe('learning', () => {
  test('reviews vocabulary with the keyboard and browses a collection', async ({ page }) => {
    await page.goto('/vocabulary');
    await expect(
      page.getByRole('heading', { level: 1, name: 'My Spanish Vocabulary & Practice' }),
    ).toBeVisible();
    await expect(page.getByRole('article', { name: 'viaje' })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Show answer' }).click();
    await expect(page.getByText('(noun) trip')).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Good (in 3 days)' }).click();
    await expect(page.getByRole('article', { name: 'sierra' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Show answer' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('(noun) mountain range')).toBeVisible();

    await page
      .getByRole('navigation', { name: 'Word collections' })
      .getByRole('link', { name: /^All vocabulary/ })
      .click();
    await page
      .getByRole('list', { name: 'Words' })
      .getByRole('link', { name: /^plaza/ })
      .click();
    await expect(page.getByRole('article', { name: 'plaza' })).toBeVisible();
    await expectAccessible(page);
  });

  test('shows learning progress and continues the series', async ({ page }) => {
    await page.goto('/progress');
    await expect(
      page.getByRole('heading', { level: 1, name: 'My Spanish Learning progress' }),
    ).toBeVisible();
    await expectAccessible(page);

    await page
      .getByRole('region', { name: 'Next goal' })
      .getByRole('link', { name: 'Continue' })
      .click();
    await expect(page).toHaveURL(/\/shows\/la-nueva-vida\/episodes\/s1e2\/briefing$/);
  });
});
