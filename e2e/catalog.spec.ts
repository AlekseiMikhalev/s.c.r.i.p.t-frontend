import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe('catalogue', () => {
  test('home → explore → filter → show → save to My Learning', async ({ page }) => {
    await page.goto('/home');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Continue your story' }),
    ).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('link', { name: /See all/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Explore Stories' })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('link', { name: 'Travel' }).click();
    await expect(page).toHaveURL(/\?category=travel$/);
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      'Un Verano en Valencia',
      'De Viaje',
    ]);

    await page.getByRole('link', { name: 'De Viaje' }).click();
    await expect(page).toHaveURL(/\/shows\/de-viaje$/);
    await expect(page.getByRole('heading', { level: 1, name: 'De Viaje' })).toBeVisible();
    await expectAccessible(page);

    const save = page.getByRole('button', { name: 'Add to My Learning' });
    await save.click();
    await expect(page.getByRole('button', { name: 'In My Learning' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await page.getByRole('tab', { name: 'Episodes' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tabpanel')).toContainText('Sara travels across Spain');
  });

  test('search is shareable through the URL', async ({ page }) => {
    await page.goto('/explore?q=valencia');
    await expect(page.getByRole('searchbox', { name: 'Search stories' })).toHaveValue('valencia');
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Un Verano en Valencia']);
  });
});
