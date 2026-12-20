import { screen, waitFor, within } from '@testing-library/react';
import i18next from 'i18next';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/node';
import { renderApp } from '@/test/render';

async function renderVocabulary(path = '/vocabulary') {
  const app = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'My Spanish Vocabulary & Practice' });
  return app;
}

const collections = () => screen.getByRole('navigation', { name: 'Word collections' });
const card = (term: string) => screen.getByRole('article', { name: term });

describe('Vocabulary review', () => {
  it('reviews today’s words one card at a time and reschedules them', async () => {
    const { user } = await renderVocabulary();

    expect(
      within(collections()).getByRole('link', { name: 'Review today, 6 words' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(card('viaje')).toBeVisible();
    expect(screen.queryByRole('group', { name: 'How well did you remember it?' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    expect(screen.getByText('(noun) trip')).toBeVisible();
    expect(screen.getByText('(noun) trip').parentElement).toHaveFocus();

    const ratings = screen.getByRole('group', { name: 'How well did you remember it?' });
    expect(within(ratings).getByRole('button', { name: 'Again (soon)' })).toBeVisible();
    expect(within(ratings).getByRole('button', { name: 'Hard (in 1 day)' })).toBeVisible();
    await user.click(within(ratings).getByRole('button', { name: 'Good (in 3 days)' }));

    expect(await screen.findByRole('article', { name: 'sierra' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Show answer' })).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('5 words left to review');
    expect(db.learning.schedule.get('viaje')).toEqual({ intervalDays: 3, dueInDays: 3 });
    expect(db.learning.reviewedToday).toBe(3);
    expect(screen.getByText('3 of 8 words reviewed.')).toBeInTheDocument();
  });

  it('sends a forgotten word to the back of today’s queue', async () => {
    const { user } = await renderVocabulary();

    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    await user.click(screen.getByRole('button', { name: 'Again (soon)' }));

    expect(await screen.findByRole('article', { name: 'sierra' })).toBeVisible();
    expect(db.learning.queue.at(-1)).toBe('viaje');
    expect(db.learning.reviewedToday).toBe(2);
  });

  it('celebrates when the queue is empty and points to the next review', async () => {
    db.learning.queue = ['viaje'];
    for (const id of ['sierra', 'montana', 'invitar', 'plan', 'genial']) {
      db.learning.schedule.set(id, { intervalDays: 3, dueInDays: 5 });
    }
    const { user } = await renderVocabulary();

    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    await user.click(screen.getByRole('button', { name: 'Easy (in 7 days)' }));

    expect(await screen.findByRole('heading', { name: 'All caught up!' })).toBeVisible();
    expect(screen.getByText(/Next review tomorrow\./)).toBeVisible();
    expect(screen.getByText('Great work!')).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Browse all vocabulary' }));
    await waitFor(() => {
      expect(
        within(collections()).getByRole('link', { name: 'All vocabulary, 16 words' }),
      ).toHaveAttribute('aria-current', 'page');
    });
  });

  it('shows the review schedule', async () => {
    await renderVocabulary();

    const schedule = screen.getByRole('region', { name: 'Spaced repetition' });
    expect(
      within(schedule)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['3 words tomorrow', '3 words in 3 days', '3 words in 7 days']);
    expect(screen.getByText('Keep going!')).toBeVisible();
    expect(screen.getByText('6 more words to strengthen your memory.')).toBeVisible();
  });

  it('keeps the card when saving the answer fails', async () => {
    server.use(
      http.post('*/me/vocabulary/:wordId/reviews', () =>
        HttpResponse.json({ detail: 'Unavailable' }, { status: 503 }),
      ),
    );
    const { user } = await renderVocabulary();

    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    await user.click(screen.getByRole('button', { name: 'Good (in 3 days)' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Your answer wasn’t saved.');
    expect(card('viaje')).toBeVisible();
  });

  it('offers the plans when the free allowance of reviews is used up', async () => {
    server.use(
      http.post('*/me/vocabulary/:wordId/reviews', () =>
        HttpResponse.json(
          { detail: { code: 'plan_limit_reached', message: 'Monthly limit reached' } },
          { status: 402 },
        ),
      ),
    );
    const { user } = await renderVocabulary();

    await user.click(screen.getByRole('button', { name: 'Show answer' }));
    await user.click(screen.getByRole('button', { name: 'Good (in 3 days)' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Upgrade to Premium to keep learning now');
    expect(within(alert).getByRole('link', { name: 'See plans' })).toHaveAttribute('href', '/plan');
    expect(card('viaje')).toBeVisible();
  });
});

describe('Vocabulary collections', () => {
  it('browses every word and opens one', async () => {
    const { user, router } = await renderVocabulary();

    await user.click(within(collections()).getByRole('link', { name: 'All vocabulary, 16 words' }));
    const words = await screen.findByRole('list', { name: 'Words' });
    expect(within(words).getAllByRole('link')).toHaveLength(16);
    expect(card('alegra')).toBeVisible();

    await user.click(within(words).getByRole('link', { name: /^plaza town square/ }));
    expect(await screen.findByRole('article', { name: 'plaza' })).toBeVisible();
    expect(router.state.location.search).toBe('?list=all&term=plaza');
    expect(within(words).getByRole('link', { name: /^plaza/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  it('opens a word linked from the player', async () => {
    await renderVocabulary('/vocabulary?term=montana');

    expect(card('montaña')).toBeVisible();
    expect(screen.getByText('(noun) mountain')).toBeVisible();
    expect(within(collections()).getByRole('link', { name: /^All vocabulary/ })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('lists a series’ words', async () => {
    await renderVocabulary('/vocabulary?list=show:la-nueva-vida');

    expect(
      within(collections()).getByRole('link', { name: 'From the series La Nueva Vida, 16 words' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('unsaves a saved word', async () => {
    const { user } = await renderVocabulary('/vocabulary?list=saved');

    expect(card('amigo')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Saved' }));

    expect(await screen.findByText(/Save words from the subtitles/)).toBeVisible();
    await waitFor(() => {
      expect(db.vocabulary.has('amigo')).toBe(false);
    });
    expect(within(collections()).getByRole('link', { name: 'Saved words, 0 words' })).toBeVisible();
  });

  it('is translated, with Russian plural forms', async () => {
    await i18next.changeLanguage('ru');
    renderApp('/vocabulary');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Мой испанский Словарь и практика' }),
    ).toBeVisible();
    const nav = screen.getByRole('navigation', { name: 'Наборы слов' });
    expect(within(nav).getByRole('link', { name: 'Повторить сегодня, 6 слов' })).toBeVisible();
    expect(screen.getByText('3 слова завтра')).toBeVisible();
  });
});

describe('Learning progress', () => {
  async function renderProgress() {
    const app = renderApp('/progress');
    await screen.findByRole('heading', { level: 1, name: 'My Spanish Learning progress' });
    return app;
  }

  it('summarises progress across episodes, words, skills and achievements', async () => {
    await renderProgress();

    const glance = screen.getByRole('region', { name: 'Your learning at a glance' });
    expect(within(glance).getByText('Overall progress: 39%')).toBeInTheDocument();
    expect(within(glance).getByText('1 / 6 episodes')).toBeVisible();
    expect(within(glance).getByText('8 / 16 vocabulary words')).toBeVisible();
    expect(within(glance).getByText('4 / 8 grammar topics')).toBeVisible();
    expect(screen.getByText('6 days')).toBeVisible();

    const skills = screen.getByRole('region', { name: 'Skill progress' });
    expect(within(skills).getByText('Vocabulary').closest('li')).toHaveTextContent('50%');

    const achievements = screen.getByRole('region', { name: 'Achievements' });
    expect(
      within(achievements)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['First episode, earned', '10 conversations, earned', '50 words, locked']);
  });

  it('shows the series and where to continue', async () => {
    await renderProgress();

    const series = screen.getByRole('region', { name: 'Series progress' });
    const current = within(series).getByRole('link', { name: 'E2 Nuevos amigos, In progress' });
    expect(current).toHaveAttribute('aria-current', 'step');
    expect(current).toHaveAttribute('href', '/shows/la-nueva-vida/episodes/s1e2/briefing');
    expect(
      within(series).getByRole('link', { name: 'E1 Un nuevo comienzo, Completed' }),
    ).toBeVisible();

    expect(screen.getByRole('link', { name: /^Continue La Nueva Vida/ })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida/episodes/s1e2/briefing',
    );
    const goal = screen.getByRole('region', { name: 'Next goal' });
    expect(goal).toHaveTextContent('Complete Episode 2: Nuevos amigos.');
    expect(within(goal).getByRole('link', { name: 'Continue' })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida/episodes/s1e2/briefing',
    );
  });

  it('suggests exploring once the series is finished', async () => {
    for (const episode of ['s1e1', 's1e2', 's1e3', 's1e4', 's1e5', 's1e6']) {
      db.catalog.progress.set(`la-nueva-vida/${episode}`, 1);
    }
    await renderProgress();

    const goal = screen.getByRole('region', { name: 'Next goal' });
    expect(goal).toHaveTextContent('You’ve finished every episode in this series.');
    expect(within(goal).getByRole('link', { name: 'Explore series' })).toHaveAttribute(
      'href',
      '/explore',
    );
    expect(screen.getByRole('link', { name: /^Continue La Nueva Vida/ })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida',
    );
  });

  it('is translated into Russian', async () => {
    await i18next.changeLanguage('ru');
    renderApp('/progress');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Мой испанский Прогресс обучения' }),
    ).toBeVisible();
    expect(screen.getByText('6 дней')).toBeVisible();
  });

  it('shows the error page when progress cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(
      http.get('*/me/progress', () => HttpResponse.json({ detail: 'Down' }, { status: 500 })),
    );
    renderApp('/progress');
    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeVisible();
  });
});
