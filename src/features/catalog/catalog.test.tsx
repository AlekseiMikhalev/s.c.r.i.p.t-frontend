import { screen, waitFor, within } from '@testing-library/react';
import i18next from 'i18next';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/node';
import { renderApp } from '@/test/render';

describe('Home', () => {
  it('invites the learner to continue the episode in progress', async () => {
    renderApp('/home');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Continue your story' }),
    ).toBeVisible();
    expect(screen.getByText('Learning Spanish (Spain) · A1–A2')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Continue Episode 2/ })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida/episodes/s1e2/watch',
    );
    const resume = screen.getByRole('link', { name: 'Continue La Nueva Vida, Nuevos amigos' });
    expect(resume).toHaveAttribute('href', '/shows/la-nueva-vida/episodes/s1e2/watch');
    expect(screen.getByText('35 min left')).toBeInTheDocument();
  });

  it('lists recommended series and links to Explore', async () => {
    renderApp('/home');

    const section = await screen.findByRole('region', { name: 'Recommended for you' });
    const titles = within(section)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent);
    expect(titles).toEqual(['La Nueva Vida', 'Un Verano en Valencia', 'Amigos de Siempre']);
    expect(within(section).getByRole('link', { name: 'La Nueva Vida' })).toHaveAttribute(
      'lang',
      'es-ES',
    );
    expect(within(section).getByRole('link', { name: /See all/ })).toHaveAttribute(
      'href',
      '/explore',
    );
  });

  it('welcomes learners who have not started anything yet', async () => {
    db.catalog.continueWatching = null;
    renderApp('/home');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Start your story' }),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Start watching' })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida',
    );
  });

  it('shows content in the interface language, with Russian plural forms', async () => {
    await i18next.changeLanguage('ru');
    renderApp('/home');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Продолжите историю' }),
    ).toBeVisible();
    expect(screen.getByText('Осталось 35 мин')).toBeInTheDocument();
    expect(screen.getAllByText('Сезон 1 · 6 эпизодов')).toHaveLength(2);
  });
});

describe('Explore', () => {
  async function renderExplore(path = '/explore') {
    const result = renderApp(path);
    await screen.findByRole('heading', { level: 1, name: 'Explore Stories' });
    return result;
  }

  const cardTitles = () =>
    screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);

  it('features the highlighted series and lists the rest', async () => {
    await renderExplore();

    expect(cardTitles()).toEqual([
      'La Nueva Vida',
      'Un Verano en Valencia',
      'Amigos de Siempre',
      'En el Trabajo',
      'De Viaje',
    ]);
    expect(screen.getByRole('link', { name: 'Start Season 1' })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida/episodes/s1e1/character',
    );
    expect(screen.getByRole('status')).toHaveTextContent('5 stories');
  });

  it('filters by category through the URL', async () => {
    const { user, router } = await renderExplore();

    await user.click(screen.getByRole('link', { name: 'Travel' }));

    await waitFor(() => {
      expect(cardTitles()).toEqual(['Un Verano en Valencia', 'De Viaje']);
    });
    expect(router.state.location.search).toBe('?category=travel');
    expect(screen.getByRole('link', { name: 'Travel' })).toHaveAttribute('aria-current', 'page');
  });

  it('searches titles and topics, ignoring accents, and keeps other filters', async () => {
    const { user, router } = await renderExplore('/explore?category=work-study');

    await user.type(screen.getByRole('searchbox', { name: 'Search stories' }), 'trabajo{Enter}');

    await waitFor(() => {
      expect(router.state.location.search).toBe('?category=work-study&q=trabajo');
    });
    expect(cardTitles()).toEqual(['En el Trabajo']);
  });

  it('filters by level', async () => {
    const { user, router } = await renderExplore();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Level' }), 'B1');

    expect(await screen.findByText('No stories match these filters.')).toBeVisible();
    expect(router.state.location.search).toBe('?level=B1');

    await user.click(screen.getByRole('link', { name: 'Clear filters' }));
    await waitFor(() => {
      expect(cardTitles()).toHaveLength(5);
    });
  });

  it('ignores invalid filter values in the URL', async () => {
    await renderExplore('/explore?category=%3Cscript%3E&level=Z9');
    expect(cardTitles()).toHaveLength(5);
  });
});

describe('Show details', () => {
  async function renderShow(path = '/shows/la-nueva-vida') {
    const result = renderApp(path);
    await screen.findByRole('heading', { level: 1 });
    return result;
  }

  it('describes the series and continues where the learner stopped', async () => {
    await renderShow();

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('La Nueva Vida');
    expect(screen.getByText('Season 1 · 6 episodes')).toBeInTheDocument();
    expect(screen.getByText('Beginner–Elementary')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue Episode 2' })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida/episodes/s1e2/watch',
    );
    const episodes = screen.getAllByRole('heading', { level: 3 });
    expect(episodes).toHaveLength(6);
    expect(screen.getByRole('link', { name: 'Nuevos amigos' })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(screen.getByRole('link', { name: 'Un nuevo comienzo' })).toHaveAttribute(
      'href',
      '/shows/la-nueva-vida/episodes/s1e1/character',
    );
  });

  it('starts at episode 1 for a series not started yet', async () => {
    await renderShow('/shows/de-viaje');
    expect(screen.getByRole('link', { name: 'Start Episode 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to My Learning' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('offers to watch again once every episode is finished', async () => {
    for (let n = 1; n <= 4; n++) db.catalog.progress.set(`de-viaje/s1e${n}`, 1);
    await renderShow('/shows/de-viaje');
    expect(screen.getByRole('link', { name: 'Watch again' })).toHaveAttribute(
      'href',
      '/shows/de-viaje/episodes/s1e1/watch',
    );
  });

  it('switches sections with the keyboard and keeps the tab in the URL', async () => {
    const { user, router } = await renderShow();

    await user.click(screen.getByRole('tab', { name: 'Episodes' }));
    await user.keyboard('{ArrowRight}');

    // The selected tab lives in the URL, so it updates after the navigation commits.
    expect(screen.getByRole('tab', { name: 'About the series' })).toHaveFocus();
    await waitFor(() => {
      expect(screen.getByRole('tabpanel')).toHaveTextContent(/Alba has just moved/);
    });
    expect(router.state.location.search).toBe('?tab=about');

    await user.keyboard('{End}');
    await waitFor(() => {
      expect(screen.getByRole('tabpanel')).toHaveTextContent('Talking about what you like');
    });
    await user.keyboard('{ArrowRight}');
    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Episodes' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
  });

  it('adds and removes the series from My Learning', async () => {
    const { user } = await renderShow();
    const toggle = screen.getByRole('button', { name: 'In My Learning' });
    expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await user.click(toggle);

    expect(screen.getByRole('button', { name: 'Add to My Learning' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await waitFor(() => {
      expect(db.catalog.learningList.has('la-nueva-vida')).toBe(false);
    });
  });

  it('rolls back the toggle when saving fails', async () => {
    server.use(
      http.delete('*/me/learning-list/:showId', () =>
        HttpResponse.json({ detail: 'Unavailable' }, { status: 503 }),
      ),
    );
    const { user } = await renderShow();

    await user.click(screen.getByRole('button', { name: 'In My Learning' }));

    expect(await screen.findByRole('button', { name: 'In My Learning' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('shows the not-found page for an unknown series', async () => {
    renderApp('/shows/nope');
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeVisible();
  });

  it('shows the error page when the series cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    server.use(
      http.get('*/shows/:showId', () => HttpResponse.json({ detail: 'Down' }, { status: 500 })),
    );
    renderApp('/shows/la-nueva-vida');
    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeVisible();
  });
});
