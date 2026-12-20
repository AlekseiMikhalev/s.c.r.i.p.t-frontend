import { screen, waitFor } from '@testing-library/react';
import i18next from 'i18next';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/node';
import { leaveApp } from '@/shared/lib/browser';
import { renderApp } from '@/test/render';

vi.mock('@/shared/lib/browser', () => ({ leaveApp: vi.fn() }));

const EMAIL = 'emma@example.com';
const PASSWORD = 'learn-spanish';

function signedOut() {
  db.session.user = null;
}

async function renderSignIn(path = '/signin') {
  signedOut();
  const app = renderApp(path);
  await screen.findByRole('heading', { level: 1 });
  return app;
}

describe('Welcome', () => {
  it('pitches the product to guests and leads to sign-up and log-in', async () => {
    signedOut();
    renderApp('/');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Learn Spanish through immersive stories',
      }),
    ).toBeVisible();
    expect(screen.getByText('Learn Spanish (Spain)')).toBeInTheDocument();
    const getStarted = screen.getAllByRole('link', { name: 'Get started' });
    expect(getStarted.map((link) => link.getAttribute('href'))).toEqual([
      '/signin?mode=signup',
      '/signin?mode=signup',
    ]);
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/signin');
    expect(screen.getByRole('list', { name: 'Why S.C.R.I.P.T.' })).toBeInTheDocument();
    // No demo video exists yet, so there is nothing to offer.
    expect(screen.queryByRole('link', { name: /demo/ })).not.toBeInTheDocument();
  });

  it('offers the demo once there is a video', async () => {
    signedOut();
    db.landing = { ...db.landing, demoVideoUrl: '/videos/demo.mp4' };
    renderApp('/');

    expect(await screen.findByRole('link', { name: 'Watch 2-minute demo' })).toHaveAttribute(
      'href',
      '/videos/demo.mp4',
    );
  });

  it('sends signed-in learners straight to Home', async () => {
    const { router } = renderApp('/');

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/home');
    });
  });
});

describe('Sign in', () => {
  it('signs in and continues to where the learner was going', async () => {
    const { user, router } = await renderSignIn('/signin?next=%2Fexplore%3Fq%3Damor');

    expect(screen.getByRole('heading', { level: 1, name: 'Log in to your account' })).toBeVisible();
    await user.type(screen.getByLabelText('Email address'), EMAIL);
    await user.type(screen.getByLabelText('Password'), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/explore');
    });
    expect(router.state.location.search).toBe('?q=amor');
  });

  it('never follows a next URL to another site', async () => {
    const { user, router } = await renderSignIn('/signin?next=%2F%2Fevil.example');

    await user.type(screen.getByLabelText('Email address'), EMAIL);
    await user.type(screen.getByLabelText('Password'), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/home');
    });
  });

  it('validates before sending and focuses the first problem', async () => {
    const { user } = await renderSignIn();

    await user.type(screen.getByLabelText('Email address'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    const email = screen.getByLabelText('Email address');
    expect(email).toHaveAccessibleDescription('Enter a valid email address.');
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveFocus();
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password.');
  });

  it('gives one message for any wrong credentials, then rate-limits', async () => {
    const { user } = await renderSignIn();

    await user.type(screen.getByLabelText('Email address'), 'nobody@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'That email and password don’t match.',
    );

    db.session.failedSignIns = 5;
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Too many attempts.');
  });

  it('shows and hides the password', async () => {
    const { user } = await renderSignIn();
    const password = screen.getByLabelText('Password');
    const toggle = screen.getByRole('button', { name: 'Show password' });

    expect(password).toHaveAttribute('type', 'password');
    await user.click(toggle);
    expect(password).toHaveAttribute('type', 'text');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  it('hands off to the sign-in provider', async () => {
    const { user } = await renderSignIn('/signin?next=%2Fexplore');

    await user.click(screen.getByRole('button', { name: 'Continue with Google' }));

    await waitFor(() => {
      expect(leaveApp).toHaveBeenCalledWith('/explore');
    });
  });

  it('refuses a provider URL outside the allowed sign-in origins', async () => {
    server.use(
      http.post('*/auth/oauth/apple/start', () =>
        HttpResponse.json({ authorizationUrl: 'https://evil.example/login' }),
      ),
    );
    vi.mocked(leaveApp).mockClear();
    const { user } = await renderSignIn();

    await user.click(screen.getByRole('button', { name: 'Continue with Apple' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t connect to Apple.');
    expect(leaveApp).not.toHaveBeenCalled();
  });

  it('switches language from the sign-in page', async () => {
    const { user } = await renderSignIn();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Interface language' }), 'ru');

    expect(await screen.findByRole('heading', { level: 1, name: 'Вход в аккаунт' })).toBeVisible();
    expect(i18next.resolvedLanguage).toBe('ru');
  });
});

describe('Sign up', () => {
  it('creates an account and starts the setup', async () => {
    const { user, router } = await renderSignIn('/signin?next=%2Fexplore');

    await user.click(screen.getByRole('link', { name: 'Create an account' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Create your account' }),
    ).toBeVisible();
    expect(router.state.location.search).toBe('?mode=signup&next=%2Fexplore');

    await user.type(screen.getByLabelText('Your name'), 'Lucía');
    await user.type(screen.getByLabelText('Email address'), 'lucia@example.com');
    await user.type(screen.getByLabelText('Password (at least 8 characters)'), 'hola-mundo');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/onboarding/profile');
    });
    expect(db.session.user).toMatchObject({ displayName: 'Lucía', onboardingCompleted: false });
  });

  it('checks the password length and an existing email', async () => {
    const { user } = await renderSignIn('/signin?mode=signup');

    await user.type(screen.getByLabelText('Your name'), 'Emma');
    await user.type(screen.getByLabelText('Email address'), EMAIL);
    const password = screen.getByLabelText('Password (at least 8 characters)');
    await user.type(password, 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(password).toHaveAccessibleDescription('Use at least 8 characters.');

    await user.type(password, '-but-long-now');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email already exists.',
    );
  });

  it('shows server-side validation next to the field', async () => {
    server.use(
      http.post('*/auth/sign-up', () =>
        HttpResponse.json(
          { detail: [{ loc: ['body', 'email'], msg: 'domain not allowed', type: 'value_error' }] },
          { status: 422 },
        ),
      ),
    );
    const { user } = await renderSignIn('/signin?mode=signup');

    await user.type(screen.getByLabelText('Your name'), 'Lucía');
    await user.type(screen.getByLabelText('Email address'), 'lucia@example.com');
    await user.type(screen.getByLabelText('Password (at least 8 characters)'), 'hola-mundo');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Email address')).toHaveAccessibleDescription(
        'Check this field.',
      );
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('Password reset', () => {
  it('confirms without revealing whether the account exists', async () => {
    const { user } = await renderSignIn();

    await user.click(screen.getByRole('link', { name: 'Forgot your password?' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Reset your password' }),
    ).toBeVisible();
    await user.type(screen.getByLabelText('Email address'), 'someone@example.com');
    await user.click(screen.getByRole('button', { name: 'Send reset link' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for someone@example.com, a reset link is on its way.',
    );
    await user.click(screen.getByRole('link', { name: 'Back to log in' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Log in to your account' }),
    ).toBeVisible();
  });

  it('sets a new password from the emailed link, even in a signed-in browser', async () => {
    // Signed in: the link must still open instead of bouncing to Home.
    const { user } = renderApp('/signin?mode=reset&token=a-one-time-reset-token');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Choose a new password' }),
    ).toBeVisible();
    await user.type(screen.getByLabelText('Password (at least 8 characters)'), 'short');
    await user.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(screen.getByText('Use at least 8 characters.')).toBeVisible();

    await user.clear(screen.getByLabelText('Password (at least 8 characters)'));
    await user.type(screen.getByLabelText('Password (at least 8 characters)'), 'a-new-password');
    await user.click(screen.getByRole('button', { name: 'Save new password' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your password has been changed. Log in with your new password.',
    );
    expect(db.session.user).toBeNull();
    await user.click(screen.getByRole('link', { name: 'Log in' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Log in to your account' }),
    ).toBeVisible();
  });

  it('explains an expired link and offers a new one', async () => {
    const { user } = await renderSignIn('/signin?mode=reset&token=expired');

    await user.type(screen.getByLabelText('Password (at least 8 characters)'), 'a-new-password');
    await user.click(screen.getByRole('button', { name: 'Save new password' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('This reset link has expired or was already used.');
    await user.click(screen.getByRole('link', { name: 'Request a new link' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Reset your password' }),
    ).toBeVisible();
  });
});

describe('Social sign-in failure', () => {
  it('says so when the provider sends the learner back with an error', async () => {
    await renderSignIn('/signin?error=oauth');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Signing in with Google or Apple didn’t work. Try again or use your email.',
    );
  });
});
