import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/node';
import { renderApp } from '@/test/render';

/** A learner who just signed up: signed in, nothing set up yet. */
function newLearner() {
  const user = db.session.user;
  if (!user) throw new Error('The seed has a signed-in learner');
  user.onboardingCompleted = false;
  db.onboarding.profile = db.onboarding.newProfile();
}

async function renderStep(path: string) {
  newLearner();
  const app = renderApp(path);
  await screen.findByRole('heading', { level: 1 });
  return app;
}

describe('onboarding guard', () => {
  it('sends learners who have not set up yet to the setup', async () => {
    newLearner();
    const { router } = renderApp('/home');

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/onboarding/profile');
    });
  });

  it('sends guests to sign in', async () => {
    db.session.user = null;
    const { router } = renderApp('/onboarding/voice');

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/signin');
    });
  });
});

describe('Language profile step', () => {
  it('saves language, level and goal, then moves to the voice assessment', async () => {
    const { user, router } = await renderStep('/onboarding');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Let’s set up your learning' }),
    ).toBeVisible();
    const steps = screen.getByRole('navigation', { name: 'Setup steps' });
    expect(within(steps).getByText('Language').closest('[aria-current]')).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(
      screen.getByRole('combobox', { name: 'What language do you want to learn?' }),
    ).toHaveValue('es-ES');

    const levels = screen.getByRole('group', { name: 'What’s your current level in Spanish?' });
    expect(within(levels).getByRole('radio', { name: 'A1 Beginner' })).toBeChecked();
    await user.click(within(levels).getByRole('radio', { name: 'B2+ Upper intermediate' }));
    const goals = screen.getByRole('group', { name: 'What’s your main goal?' });
    await user.click(within(goals).getByRole('radio', { name: 'Use Spanish for travel' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/onboarding/voice');
    });
    expect(db.onboarding.profile).toMatchObject({
      level: 'B2',
      levelSource: 'self',
      goal: 'travel',
    });
  });

  it('explains levels on request', async () => {
    const { user } = await renderStep('/onboarding/profile');
    const help = screen.getByRole('button', { name: 'About levels' });

    expect(help).toHaveAttribute('aria-expanded', 'false');
    await user.click(help);

    expect(help).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('group', { name: 'What’s your current level in Spanish?' }),
    ).toHaveAccessibleDescription(/Not sure\? Pick your best guess/);
  });

  it('reports a failed save and stays on the step', async () => {
    server.use(
      http.patch('*/me/learning-profile', () =>
        HttpResponse.json({ detail: 'Unavailable' }, { status: 503 }),
      ),
    );
    const { user, router } = await renderStep('/onboarding/profile');

    await user.click(screen.getByRole('button', { name: 'Continue' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t save that.');
    expect(router.state.location.pathname).toBe('/onboarding/profile');
  });

  it('lets the learner skip the whole setup', async () => {
    const { user, router } = await renderStep('/onboarding/profile');

    await user.click(screen.getByRole('button', { name: 'Skip setup' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/home');
    });
    expect(db.session.user?.onboardingCompleted).toBe(true);
    expect(db.onboarding.profile.level).toBe('A1');
  });

  it('records the learner’s time zone, and still finishes if that fails', async () => {
    const zone = vi
      .spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions')
      .mockReturnValue({ timeZone: 'Europe/Madrid' } as Intl.ResolvedDateTimeFormatOptions);
    const first = await renderStep('/onboarding/profile');
    await first.user.click(screen.getByRole('button', { name: 'Skip setup' }));
    await waitFor(() => {
      expect(first.router.state.location.pathname).toBe('/home');
    });
    zone.mockRestore();
    expect(db.account.settings.timeZone).toBe('Europe/Madrid');
    first.unmount();

    server.use(
      http.patch('*/me/settings', () => HttpResponse.json({ detail: 'Down' }, { status: 503 })),
    );
    const second = await renderStep('/onboarding/profile');
    await second.user.click(screen.getByRole('button', { name: 'Skip setup' }));
    await waitFor(() => {
      expect(second.router.state.location.pathname).toBe('/home');
    });
  });
});

describe('Voice assessment step', () => {
  it('introduces the conversation with the character', async () => {
    await renderStep('/onboarding/voice');

    expect(screen.getByRole('heading', { level: 1, name: 'Quick voice assessment' })).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Let’s check your Spanish speaking level' }),
    ).toBeVisible();
    expect(screen.getByRole('img', { name: 'Alba' })).toBeInTheDocument();
    expect(
      screen.getByText('¡Hola! Soy Alba. ¿Te apetece charlar un poco conmigo en español?'),
    ).toHaveAttribute('lang', 'es-ES');
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/profile');
    const steps = screen.getByRole('navigation', { name: 'Setup steps' });
    expect(within(steps).getByRole('link', { name: 'Language, done' })).toHaveAttribute(
      'href',
      '/onboarding/profile',
    );
  });

  it('takes typed answers when the browser cannot record, then shows the level', async () => {
    const consoleError = vi.spyOn(console, 'error');
    const { user } = await renderStep('/onboarding/voice');

    await user.click(screen.getByRole('button', { name: 'Start voice assessment' }));

    // jsdom has no MediaRecorder: the step explains and falls back to typing.
    expect(screen.getByText(/This browser can’t record audio here/)).toBeInTheDocument();
    for (let question = 1; question <= 4; question += 1) {
      const heading = await screen.findByRole('heading', { name: `Question ${question} of 4` });
      expect(heading).toHaveFocus();
      if (question === 1) {
        await user.click(screen.getByRole('button', { name: 'Send answer' }));
        expect(screen.getByLabelText('Your answer in Spanish')).toHaveAccessibleDescription(
          'Write a short answer first.',
        );
      }
      await user.type(
        screen.getByLabelText('Your answer in Spanish'),
        'Me gusta mucho leer novelas y pasear por la ciudad con mis amigos los fines de semana.',
      );
      await user.click(screen.getByRole('button', { name: 'Send answer' }));
    }

    expect(
      await screen.findByRole('heading', { name: 'Your speaking level: B1' }),
    ).toBeInTheDocument();
    expect(db.onboarding.profile).toMatchObject({ level: 'B1', levelSource: 'assessment' });
    expect(screen.getByRole('link', { name: 'Continue' })).toHaveAttribute(
      'href',
      '/onboarding/preferences',
    );
    // React reports sibling elements that share a key (each question re-keys its line and form).
    expect(consoleError).not.toHaveBeenCalledWith(
      expect.stringContaining('same key'),
      ...([expect.anything()] as unknown[]),
    );
    consoleError.mockRestore();
  });

  it('can be skipped for now', async () => {
    const { user, router } = await renderStep('/onboarding/voice');

    await user.click(screen.getByRole('button', { name: 'Skip for now' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/onboarding/preferences');
    });
  });
});

describe('Preferences step', () => {
  it('saves interests and daily time, finishes the setup and opens Home', async () => {
    const { user, router } = await renderStep('/onboarding/preferences');

    const interests = screen.getByRole('group', { name: 'What are you into?' });
    await user.click(within(interests).getByRole('checkbox', { name: 'Mystery' }));
    await user.click(within(interests).getByRole('checkbox', { name: 'Food & culture' }));
    const minutes = screen.getByRole('group', { name: 'How much time per day?' });
    expect(within(minutes).getByRole('radio', { name: '10 min' })).toBeChecked();
    await user.click(within(minutes).getByRole('radio', { name: '20 min' }));
    await user.click(screen.getByRole('button', { name: 'Finish setup' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/home');
    });
    expect(db.onboarding.profile).toMatchObject({
      interests: ['mystery', 'food'],
      dailyMinutes: 20,
    });
    expect(db.session.user?.onboardingCompleted).toBe(true);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Continue your story' }),
    ).toBeVisible();
  });
});
