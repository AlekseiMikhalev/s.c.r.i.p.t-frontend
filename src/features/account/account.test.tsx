import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18next from 'i18next';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/node';
import { leaveApp } from '@/shared/lib/browser';
import { renderApp } from '@/test/render';

vi.mock('@/shared/lib/browser', () => ({ leaveApp: vi.fn() }));

async function renderProfile() {
  const app = renderApp('/profile');
  await screen.findByRole('heading', { level: 1, name: 'My Profile Account & settings' });
  return app;
}

async function renderSubscription(path = '/plan') {
  const app = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'My account Subscription & usage' });
  return app;
}

describe('Profile & settings', () => {
  it('shows the learner, their goal, plan and level', async () => {
    await renderProfile();

    expect(screen.getByRole('heading', { name: 'Emma' })).toBeVisible();
    expect(screen.getByText('Spanish learner')).toBeVisible();
    expect(screen.getByRole('link', { name: /My goals\s*Speak with confidence/ })).toHaveAttribute(
      'href',
      '/onboarding/profile',
    );
    expect(screen.getByRole('link', { name: /My plan\s*15 minutes a day/ })).toHaveAttribute(
      'href',
      '/onboarding/preferences',
    );
    expect(screen.getByText('A2 (Elementary)')).toBeVisible();
    const scale = screen.getByRole('list', { name: 'CEFR levels' });
    expect(within(scale).getByText('A2')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText('emma@example.com')).toBeVisible();
    expect(
      screen.getByRole('navigation', { name: 'Account' }).querySelector('[aria-current="page"]'),
    ).toHaveTextContent('Profile');
  });

  it('edits the practice reminder', async () => {
    const { user } = await renderProfile();

    const reminders = screen.getByRole('button', { name: /Reminders\s*On · 18:00/ });
    await user.click(reminders);
    expect(reminders).toHaveAttribute('aria-expanded', 'true');

    fireEvent.change(screen.getByLabelText('Remind me at'), { target: { value: '07:30' } });
    await waitFor(() => {
      expect(db.account.settings.reminder.time).toBe('07:30');
    });

    await user.click(screen.getByRole('switch', { name: 'Daily practice reminder' }));
    expect(screen.getByRole('switch', { name: 'Daily practice reminder' })).not.toBeChecked();
    await waitFor(() => {
      expect(db.account.settings.reminder.enabled).toBe(false);
    });
    expect(screen.getByRole('button', { name: /Reminders\s*Off/ })).toBeVisible();
    expect(screen.getByLabelText('Remind me at')).toBeDisabled();
  });

  it('saves preferences as they change', async () => {
    const { user } = await renderProfile();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Subtitles' }), 'original');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Playback speed' }), '1.25');
    const offline = screen.getByRole('switch', { name: 'Offline mode' });
    expect(offline).toHaveAccessibleDescription('Download episodes to learn without internet');
    await user.click(offline);

    await waitFor(() => {
      expect(db.account.settings.preferences).toEqual({
        subtitles: 'original',
        playbackRate: 1.25,
        speakingPractice: true,
        offlineMode: true,
      });
    });
  });

  it('switches the interface language', async () => {
    const { user } = await renderProfile();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Interface language' }), 'ru');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Мой профиль Аккаунт и настройки' }),
    ).toBeVisible();
    expect(screen.getByText('Изучаю испанский')).toBeVisible();
    expect(screen.getByText('15 минут в день')).toBeVisible();
  });

  it('reverts a setting the server refuses', async () => {
    server.use(
      http.patch('*/me/settings', () => HttpResponse.json({ detail: 'Down' }, { status: 503 })),
    );
    const { user } = await renderProfile();

    await user.click(screen.getByRole('switch', { name: 'Speaking practice' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Your change wasn’t saved.');
    expect(screen.getByRole('switch', { name: 'Speaking practice' })).toBeChecked();
  });

  it('signs out', async () => {
    const { user, router } = await renderProfile();

    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/signin');
    });
    expect(db.session.user).toBeNull();
  });
});

describe('Subscription & usage', () => {
  it('shows the plan, usage and the other plans', async () => {
    await renderSubscription();

    const current = screen.getByRole('region', { name: 'Your plan' });
    expect(current).toHaveTextContent('Premium Active');
    expect(current).toHaveTextContent('Renews on Jan 28, 2027');

    const usage = screen.getByRole('region', { name: 'Your usage this month' });
    expect(within(usage).getByText('34 min')).toBeVisible();
    expect(within(usage).getByText('Your plan has no limits.')).toBeVisible();

    expect(screen.getByRole('article', { name: 'Premium' })).toHaveTextContent('Your current plan');
    expect(screen.getByRole('article', { name: 'Premium Annual' })).toHaveTextContent(
      '$59.99 / yearinstead of $119.88',
    );
    expect(screen.getByRole('region', { name: 'Get even more with Premium' })).toBeVisible();
  });

  it('changes plan through checkout and shows the result', async () => {
    const { user, router } = await renderSubscription();

    await user.click(screen.getByRole('button', { name: 'Switch to Premium Annual' }));

    await waitFor(() => {
      expect(router.state.location.search).toBe('?checkout=success');
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Thanks! Your plan is being updated',
    );
    expect(await screen.findByRole('article', { name: 'Premium Annual' })).toHaveTextContent(
      'Your current plan',
    );
    expect(leaveApp).not.toHaveBeenCalled();
  });

  it('refreshes the plan until Stripe’s webhook has upgraded it', async () => {
    db.account.subscription.planId = 'free';
    await renderSubscription('/plan?checkout=success');
    expect(screen.getByRole('region', { name: 'Your plan' })).toHaveTextContent('Free');

    // The webhook lands a moment after the learner is back.
    db.account.subscription.planId = 'premium';
    await waitFor(
      () => {
        expect(screen.getByRole('region', { name: 'Your plan' })).toHaveTextContent('Premium');
      },
      { timeout: 5_000 },
    );
  });

  it('leaves for Stripe Checkout', async () => {
    server.use(
      http.post('*/billing/checkout-session', () =>
        HttpResponse.json({ url: 'https://checkout.stripe.com/c/pay/cs_test_1' }),
      ),
    );
    const { user } = await renderSubscription();

    await user.click(screen.getByRole('button', { name: 'Switch to Premium Annual' }));

    await waitFor(() => {
      expect(leaveApp).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_test_1');
    });
  });

  it('refuses to redirect anywhere but Stripe', async () => {
    vi.mocked(leaveApp).mockClear();
    server.use(
      http.post('*/billing/portal-session', () =>
        HttpResponse.json({ url: 'https://billing.example.com/phish' }),
      ),
    );
    const { user } = await renderSubscription();

    await user.click(screen.getByRole('button', { name: 'Update payment method' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We couldn’t open the billing page.',
    );
    expect(leaveApp).not.toHaveBeenCalled();
  });

  it('cancels through the billing portal when switching to Free', async () => {
    const { user } = await renderSubscription();

    await user.click(screen.getByRole('button', { name: 'Switch to Free' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Your billing changes are saved.');
    expect(
      await within(screen.getByRole('region', { name: 'Your plan' })).findByText(
        'Ends on Jan 28, 2027',
      ),
    ).toBeVisible();
  });

  it('shows limits on the free plan', async () => {
    db.account.subscription.planId = 'free';
    await renderSubscription('/plan?checkout=cancelled');

    expect(screen.getByRole('status')).toHaveTextContent('Checkout was cancelled.');
    const usage = screen.getByRole('region', { name: 'Your usage this month' });
    expect(within(usage).getByText('24 / 5')).not.toBeNull();
    expect(screen.queryByRole('region', { name: 'Manage subscription' })).toBeNull();
  });

  it('is translated into Russian', async () => {
    await i18next.changeLanguage('ru');
    renderApp('/plan');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Мой аккаунт Подписка и использование',
      }),
    ).toBeVisible();
    expect(screen.getByRole('article', { name: 'Премиум' })).toHaveTextContent('9,99');
  });
});
