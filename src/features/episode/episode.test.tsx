import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import i18next from 'i18next';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/node';
import { renderApp } from '@/test/render';

const EPISODE = '/shows/la-nueva-vida/episodes/s1e2';
const KEY = 'la-nueva-vida/s1e2';

async function renderEpisode(step: string) {
  const app = renderApp(`${EPISODE}/${step}`);
  await screen.findByRole('heading', { level: 1 });
  return app;
}

function seekTo(seconds: number) {
  fireEvent.change(screen.getByRole('slider', { name: 'Playback position' }), {
    target: { value: String(seconds) },
  });
}

describe('Character selection', () => {
  it('shows the cast with the current character selected and switches perspective', async () => {
    const { user, router } = await renderEpisode('character');

    expect(screen.getByRole('heading', { level: 1, name: 'Choose your character' })).toBeVisible();
    const cast = screen.getByRole('group', { name: 'Characters' });
    expect(within(cast).getAllByRole('radio')).toHaveLength(3);
    expect(within(cast).getByRole('radio', { name: /^Alba/ })).toBeChecked();
    expect(screen.getByRole('heading', { name: 'As Alba, you will…' })).toBeVisible();

    await user.click(within(cast).getByRole('radio', { name: /^Hugo/ }));
    expect(screen.getByRole('heading', { name: 'As Hugo, you will…' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Continue as Hugo' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${EPISODE}/briefing`);
    });
    expect(db.episodes.characterByShow.get('la-nueva-vida')).toBe('hugo');
    expect(screen.getByRole('link', { name: 'Back to La Nueva Vida' })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida',
    );
  });
});

describe('Episode briefing', () => {
  it('introduces the episode and starts it', async () => {
    await renderEpisode('briefing');

    expect(
      screen.getByRole('heading', { level: 1, name: /Episode 2\s*Nuevos amigos/ }),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Alba conoce a nuevas personas en Granada y empieza a construir sus primeras amistades.',
      ),
    ).toHaveAttribute('lang', 'es-ES');
    expect(screen.getByText('≈ 44 min')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'In this episode, you will…' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Start Episode 2/ })).toHaveAttribute(
      'href',
      `${EPISODE}/watch`,
    );
    expect(screen.getByRole('heading', { name: 'Episode summary' })).toBeVisible();
  });

  it('lists key moments, vocabulary and the grammar focus in tabs', async () => {
    const { user, router } = await renderEpisode('briefing');

    await user.click(screen.getByRole('tab', { name: 'Key moments' }));
    // The tab lives in the URL, so the panel updates once the navigation commits.
    expect(
      await screen.findByRole('link', { name: 'Watch from 05:24: Coffee at the plaza' }),
    ).toHaveAttribute('href', `${EPISODE}/watch?t=324`);

    expect(router.state.location.search).toBe('?tab=moments');

    await user.click(screen.getByRole('tab', { name: 'Vocabulary (12)' }));
    const panel = screen.getByRole('tabpanel');
    expect(await within(panel).findByText('alegra')).toHaveAttribute('lang', 'es-ES');
    expect(within(panel).getByText(/to make happy; to please/)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Grammar focus' }));
    expect(await screen.findByRole('heading', { name: 'Me gusta + infinitive' })).toBeVisible();
  });
});

describe('Cinematic player', () => {
  it('resumes where the learner stopped and shows subtitles with a translation', async () => {
    const { user } = await renderEpisode('watch');

    const position = screen.getByRole('slider', { name: 'Playback position' });
    expect(position).toHaveAttribute('aria-valuetext', '08:48 of 44:00');
    expect(screen.getByRole('img', { name: 'Scene from the episode' })).toBeInTheDocument();

    seekTo(17);
    expect(screen.getByText('Great! I’m so happy to meet you.')).toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Subtitles' }), 'ES');
    expect(screen.queryByText('Great! I’m so happy to meet you.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'alegra' })).toBeInTheDocument();
  });

  it('starts at a key moment from the briefing', async () => {
    await renderEpisode('watch?t=324');

    expect(screen.getByRole('slider', { name: 'Playback position' })).toHaveAttribute(
      'aria-valuetext',
      '05:24 of 44:00',
    );
  });

  it('explains a subtitle word and saves it to the vocabulary', async () => {
    const { user } = await renderEpisode('watch');
    seekTo(17);

    const word = screen.getByRole('button', { name: 'alegra' });
    await user.click(word);

    const card = screen.getByRole('dialog', { name: 'alegra' });
    expect(card).toHaveFocus();
    expect(within(card).getByText('(verb) to make happy; to please')).toBeInTheDocument();
    expect(within(card).getByText('I’m happy to meet you.')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'See more examples' })).toHaveAttribute(
      'href',
      '/vocabulary?term=alegrar',
    );

    await user.click(within(card).getByRole('button', { name: 'Save to vocabulary' }));
    expect(within(card).getByRole('button', { name: 'Saved to vocabulary' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await waitFor(() => {
      expect(db.vocabulary.has('alegrar')).toBe(true);
    });

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(word).toHaveFocus();
  });

  it('jumps through the transcript', async () => {
    const { user } = await renderEpisode('watch');

    const toggle = screen.getByRole('button', { name: 'Transcript' });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const transcript = screen.getByRole('region', { name: 'Transcript' });
    await user.click(within(transcript).getByRole('button', { name: /^00:11 Hugo/ }));

    expect(screen.getByRole('slider', { name: 'Playback position' })).toHaveAttribute(
      'aria-valuetext',
      '00:11 of 44:00',
    );
    expect(within(transcript).getByRole('button', { name: /^00:11 Hugo/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('toggles playback, rewinds and remembers the position', async () => {
    const { user, unmount } = await renderEpisode('watch');

    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Pause' }));

    await user.click(screen.getByRole('button', { name: 'Back 10 seconds' }));
    expect(screen.getByRole('slider', { name: 'Playback position' })).toHaveAttribute(
      'aria-valuetext',
      expect.stringMatching(/^08:3\d of 44:00$/) as string,
    );
    unmount();
    await waitFor(() => {
      expect(db.catalog.progress.get(KEY)).toBeLessThan(0.2);
    });
  });

  it('saves the position when the tab is closed mid-play', async () => {
    const { user } = await renderEpisode('watch');

    await user.click(screen.getByRole('button', { name: 'Play' }));
    seekTo(1320);
    window.dispatchEvent(new Event('pagehide'));

    await waitFor(() => {
      expect(db.catalog.progress.get(KEY)).toBeCloseTo(0.5, 1);
    });
  });

  it('explains a Premium-only episode and offers the plans', async () => {
    server.use(
      http.get('*/shows/:showId/episodes/:episodeId/script', () =>
        HttpResponse.json(
          { detail: { code: 'premium_required', message: 'Premium includes every episode' } },
          { status: 402 },
        ),
      ),
    );
    renderApp(`${EPISODE}/watch`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'This episode is part of Premium' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'See plans' })).toHaveAttribute('href', '/plan');
    expect(screen.queryByRole('button', { name: 'Reload page' })).not.toBeInTheDocument();
  });

  it('moves on to practice at the end of the episode', async () => {
    const { user, router } = await renderEpisode('watch');

    seekTo(2640);
    expect(screen.getByRole('status')).toHaveTextContent('Episode finished');
    await user.click(screen.getByRole('button', { name: 'Continue to practice' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${EPISODE}/practice`);
    });
    expect(db.episodes.completedSteps.get(KEY)?.has('watch')).toBe(true);
  });
});

describe('Interactive practice', () => {
  it('answers with a suggested reply, gets feedback and support, and moves through the turns', async () => {
    const { user, router } = await renderEpisode('practice');

    expect(screen.getByText('¿Y tú? ¿Qué te gusta hacer en tu tiempo libre?')).toHaveAttribute(
      'lang',
      'es-ES',
    );
    expect(screen.getByRole('navigation', { name: 'Episode steps' })).toBeInTheDocument();
    const suggestions = screen.getByRole('list', { name: 'Suggested replies' });
    await user.click(within(suggestions).getByRole('button', { name: /Me gusta viajar\./ }));

    expect(await screen.findByText('Great!')).toBeInTheDocument();
    expect(screen.getByText('You used “Me gusta + infinitive” correctly.')).toBeInTheDocument();
    const support = screen.getByRole('region', { name: 'Learning support' });
    expect(within(support).getByRole('heading', { name: 'Need a little help?' })).toBeVisible();
    await user.click(within(support).getByRole('tab', { name: 'Explain' }));
    expect(within(support).getByRole('heading', { name: 'How “gustar” works' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('¿Y de dónde eres?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Skip speaking' }));
    expect(await screen.findByText('¿Quieres venir a tomar algo esta tarde?')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Skip speaking' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${EPISODE}/decide`);
    });
    expect(db.episodes.completedSteps.get(KEY)?.has('practice')).toBe(true);
  });

  it('offers the plans when the free practice allowance is used up', async () => {
    server.use(
      http.post('*/shows/:showId/episodes/:episodeId/practice/:turnId/answers', () =>
        HttpResponse.json(
          { detail: { code: 'plan_limit_reached', message: 'Monthly limit reached' } },
          { status: 402 },
        ),
      ),
    );
    const { user } = await renderEpisode('practice');

    const suggestions = screen.getByRole('list', { name: 'Suggested replies' });
    await user.click(within(suggestions).getByRole('button', { name: /Me gusta viajar\./ }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Upgrade to Premium to keep learning now');
    expect(within(alert).getByRole('link', { name: 'See plans' })).toHaveAttribute('href', '/plan');
  });

  it('types a reply when the browser cannot record, and can try again', async () => {
    const { user } = await renderEpisode('practice');

    expect(screen.getByText(/Recording isn’t available here/)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Your reply in Spanish'), 'Hola');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    expect(await screen.findByText('Let’s try again')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try another response' }));
    expect(screen.getByRole('heading', { name: 'Your turn to speak' })).toBeVisible();
  });

  it('opens learning support before answering', async () => {
    const { user } = await renderEpisode('practice');

    await user.click(screen.getByRole('button', { name: 'Learning support' }));
    const support = screen.getByRole('region', { name: 'Learning support' });
    expect(within(support).getByText(/Me gusta \+ infinitive/)).toBeInTheDocument();
    await user.click(within(support).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('region', { name: 'Learning support' })).not.toBeInTheDocument();
  });

  it('shows translations in the interface language', async () => {
    await i18next.changeLanguage('ru');
    await renderEpisode('practice');

    expect(
      await screen.findByText('А ты? Что ты любишь делать в свободное время?'),
    ).toBeInTheDocument();
  });
});

describe('Narrative decision', () => {
  it('previews the consequences and records the choice', async () => {
    const { user, router } = await renderEpisode('decide');

    const options = screen.getByRole('group', { name: 'A decision for Alba' });
    expect(within(options).getByRole('radio', { name: /Go on the trip/ })).toBeChecked();
    expect(screen.getByRole('heading', { name: 'If you go on the trip…' })).toBeVisible();

    await user.click(within(options).getByRole('radio', { name: /Stay in Granada/ }));
    expect(screen.getByRole('heading', { name: 'If you stay in Granada…' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Confirm choice' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`${EPISODE}/recap`);
    });
    expect(db.episodes.decisions.get(KEY)).toBe('stay');
    expect(db.catalog.progress.get(KEY)).toBe(1);
    expect(
      await screen.findByText(/chose to stay in Granada to explore the city/),
    ).toBeInTheDocument();
  });

  it('reports a choice that could not be saved', async () => {
    server.use(
      http.post('*/episodes/:episodeId/decision', () =>
        HttpResponse.json({ detail: 'Unavailable' }, { status: 503 }),
      ),
    );
    const { user } = await renderEpisode('decide');

    await user.click(screen.getByRole('button', { name: 'Confirm choice' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t save that.');
  });
});

describe('Episode recap', () => {
  it('summarises the episode, scores it and leads to the next one', async () => {
    db.episodes.answers.set(KEY, new Map([['free-time', 'great']]));
    db.episodes.completedSteps.set(KEY, new Set(['watch', 'practice', 'decide']));
    await renderEpisode('recap');

    expect(screen.getByRole('heading', { level: 1, name: 'Episode complete!' })).toBeVisible();
    expect(screen.getByText(/You finished Episode 2:/)).toHaveTextContent(
      'You finished Episode 2: Nuevos amigos.',
    );
    expect(screen.getByText(/Alba met new people/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Episode mastery: 92%' })).toBeVisible();
    const performance = screen.getByRole('region', { name: 'Your performance' });
    expect(within(performance).getByText('Speaking').parentElement).toHaveTextContent('100%');
    expect(screen.getByRole('link', { name: /Continue to Episode 3/ })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida/episodes/s1e3/briefing',
    );

    await waitFor(() => {
      expect(db.episodes.completedSteps.get(KEY)?.has('recap')).toBe(true);
    });
    const steps = screen.getByRole('navigation', { name: 'Episode steps' });
    await waitFor(() => {
      expect(within(steps).getByRole('link', { name: 'Recap, done' })).toHaveAttribute(
        'aria-current',
        'step',
      );
    });
  });

  it('goes back to the series after its last episode', async () => {
    renderApp('/shows/la-nueva-vida/episodes/s1e6/recap');

    await screen.findByRole('heading', { level: 1, name: 'Episode complete!' });
    const links = screen.getAllByRole('link', { name: 'Back to La Nueva Vida' });
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/shows/la-nueva-vida',
      '/shows/la-nueva-vida',
    ]);
    expect(screen.queryByRole('link', { name: /Continue to Episode/ })).not.toBeInTheDocument();
  });
});

describe('episode routes', () => {
  it('shows not found for an unknown episode', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderApp('/shows/la-nueva-vida/episodes/s9e9/briefing');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    consoleError.mockRestore();
  });
});
