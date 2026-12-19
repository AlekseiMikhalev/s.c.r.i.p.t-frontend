import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(results.violations).toEqual([]);
}

/*
 * The mock backend lives in the page, so a full reload signs the demo learner back in. These
 * journeys therefore sign out through the UI and stay inside the SPA from then on.
 */
async function signOut(page: Page) {
  await page.goto('/home');
  await page.getByRole('button', { name: /^Account menu/ }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/signin$/);
}

test.describe('sign-in and onboarding', () => {
  test('sign out → log in again → Home', async ({ page }) => {
    await signOut(page);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Log in to your account' }),
    ).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('link', { name: 'S.C.R.I.P.T. Learner Studio, home' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Learn Spanish through immersive stories' }),
    ).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('link', { name: 'Log in' }).click();
    await page.getByLabel('Email address').fill('emma@example.com');
    await page.getByLabel('Password', { exact: true }).fill('learn-spanish');
    await page.getByRole('button', { name: 'Log in' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Continue your story' }),
    ).toBeVisible();
  });

  test('sign up → language profile → voice assessment (typed) → preferences → Home', async ({
    page,
  }) => {
    await signOut(page);
    await page.getByRole('link', { name: 'Create an account' }).click();
    await page.getByLabel('Your name').fill('Lucía');
    await page.getByLabel('Email address').fill('lucia@example.com');
    await page.getByLabel('Password (at least 8 characters)').fill('hola-mundo');
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(page).toHaveURL(/\/onboarding\/profile$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Let’s set up your learning' }),
    ).toBeVisible();
    await expectAccessible(page);
    await page.getByText('A2', { exact: true }).click();
    await page.getByText('Understand everyday Spanish').click();
    await page.getByRole('button', { name: 'Continue' }).click();

    await expect(page).toHaveURL(/\/onboarding\/voice$/);
    await expectAccessible(page);
    await page.getByRole('button', { name: 'Start voice assessment' }).click();
    await page.getByRole('button', { name: 'Type instead' }).click();
    for (let question = 1; question <= 4; question += 1) {
      const heading = page.getByRole('heading', { name: `Question ${question} of 4` });
      // Each new question takes focus (the first one follows the "Type instead" click).
      if (question > 1) await expect(heading).toBeFocused();
      else await expect(heading).toBeVisible();
      await page.getByLabel('Your answer in Spanish').fill('Me llamo Lucía y vivo en Madrid.');
      await page.getByRole('button', { name: 'Send answer' }).click();
    }
    await expect(page.getByRole('heading', { name: 'Your speaking level: A2' })).toBeVisible();
    await expectAccessible(page);
    await page.getByRole('link', { name: 'Continue' }).click();

    await expect(page).toHaveURL(/\/onboarding\/preferences$/);
    await expectAccessible(page);
    await page.getByText('Mystery').click();
    await page.getByRole('button', { name: 'Finish setup' }).click();

    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole('button', { name: 'Account menu for Lucía' })).toBeVisible();
  });
});
