import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

test.describe('account', () => {
  test('edits profile settings', async ({ page }) => {
    await page.goto('/profile');
    await expect(
      page.getByRole('heading', { level: 1, name: 'My Profile Account & settings' }),
    ).toBeVisible();
    await expectAccessible(page);

    const offline = page.getByRole('switch', { name: 'Offline mode' });
    await offline.click();
    await expect(offline).toBeChecked();
    await page.getByRole('button', { name: /Reminders/ }).click();
    await expect(page.getByLabel('Remind me at')).toBeVisible();
    await expectAccessible(page);
  });

  test('changes plan and returns from checkout', async ({ page }) => {
    await page.goto('/plan');
    await expect(
      page.getByRole('heading', { level: 1, name: 'My account Subscription & usage' }),
    ).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Switch to Premium Annual' }).click();
    await expect(page).toHaveURL(/\/plan\?checkout=success$/);
    await expect(page.getByRole('status')).toContainText('Thanks!');
    await expect(page.getByRole('article', { name: 'Premium Annual' })).toContainText(
      'Your current plan',
    );
  });

  test('reads notifications and opens one', async ({ page }) => {
    await page.goto('/activity');
    await expect(
      page.getByRole('heading', { level: 1, name: 'My account Notifications & activity' }),
    ).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Mark all as read' }).click();
    await expect(page.getByRole('link', { name: 'Notifications', exact: true })).toBeVisible();
    await page
      .getByRole('region', { name: /^Notifications/ })
      .getByRole('link', { name: /Practice reminder/ })
      .click();
    await expect(page).toHaveURL(/\/vocabulary$/);
  });
});
