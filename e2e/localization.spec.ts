import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('interface language', () => {
  test('follows the browser language on first visit', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'ru-RU' });
    const page = await context.newPage();
    await page.goto('/home');

    await expect(page.getByRole('heading', { level: 1, name: 'Продолжите историю' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await context.close();
  });

  test('switches to Russian from the account menu and remembers the choice', async ({ page }) => {
    await page.goto('/home');
    await page.getByRole('button', { name: 'Account menu for Emma' }).click();
    await page.getByRole('combobox', { name: 'Interface language' }).selectOption('ru');

    // UI copy and backend content (episode summaries) both switch language.
    await expect(page.getByRole('heading', { level: 1, name: 'Продолжите историю' })).toBeVisible();
    await expect(page.getByText('Осталось 35 мин')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');

    await page.reload();
    await expect(page.getByRole('navigation', { name: 'Основная навигация' })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(results.violations).toEqual([]);
  });
});
