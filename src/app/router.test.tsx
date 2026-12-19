import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/node';
import { renderApp } from '@/test/render';

describe('app routes', () => {
  it('lets a signed-in learner open protected screens', async () => {
    const { router } = renderApp('/progress');

    expect(
      await screen.findByRole('heading', { level: 1, name: /Learning progress$/ }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/progress');
  });

  it('sends guests to sign in and remembers where they were going', async () => {
    db.session.user = null;
    const { router } = renderApp('/vocabulary?deck=today');

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/signin');
    });
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe(
      '/vocabulary?deck=today',
    );
  });

  it('keeps public screens open to guests', async () => {
    db.session.user = null;
    renderApp('/');

    expect(
      await screen.findByRole('heading', { level: 1, name: /through immersive stories/ }),
    ).toBeInTheDocument();
  });

  it('shows the error page when the session cannot be loaded', async () => {
    server.use(
      http.get('*/auth/session', () =>
        HttpResponse.json({ detail: 'Database unavailable' }, { status: 503 }),
      ),
    );
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderApp('/home');

    expect(
      await screen.findByRole('heading', { name: 'Something went wrong' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload page' })).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalled();
  });
});
