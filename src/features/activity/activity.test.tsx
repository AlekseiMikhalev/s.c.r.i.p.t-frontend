import { screen, waitFor, within } from '@testing-library/react';
import i18next from 'i18next';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/node';
import { renderApp } from '@/test/render';

async function renderActivity() {
  const app = renderApp('/activity');
  await screen.findByRole('heading', { level: 1, name: 'My account Notifications & activity' });
  return app;
}

const notifications = () => screen.getByRole('region', { name: /^Notifications/ });

describe('Notifications & activity', () => {
  it('lists notifications with the unread ones first marked as new', async () => {
    await renderActivity();

    expect(screen.getByRole('heading', { name: 'Notifications (2 unread)' })).toBeVisible();
    const links = within(notifications()).getAllByRole('link');
    expect(links).toHaveLength(5);
    expect(links[0]).toHaveAccessibleName(/^New: Keep your streak!/);
    expect(links[0]).toHaveTextContent('2h ago');
    expect(links[2]).toHaveAccessibleName(/^New episode available/);
  });

  it('marks everything as read, including the header bell', async () => {
    const { user } = await renderActivity();
    expect(await screen.findByRole('link', { name: 'Notifications, 2 unread' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Mark all as read' }));

    expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Notifications' })).toBeVisible();
    await waitFor(() => {
      expect(db.activity.read.size).toBe(5);
    });
  });

  it('opens a notification and marks it read', async () => {
    const { user, router } = await renderActivity();

    await user.click(within(notifications()).getByRole('link', { name: /Achievement unlocked/ }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/progress');
    });
    await waitFor(() => {
      expect(db.activity.read.has('n-achievement')).toBe(true);
    });
  });

  it('does not link to anywhere outside the app', async () => {
    server.use(
      http.get('*/notifications', () =>
        HttpResponse.json({
          unreadCount: 1,
          items: [
            {
              id: 'x',
              kind: 'reminder',
              title: 'Hi',
              body: 'Click me',
              createdAt: new Date().toISOString(),
              read: false,
              link: '//evil.example',
            },
          ],
        }),
      ),
    );
    await renderActivity();

    expect(within(notifications()).queryByRole('link')).toBeNull();
    expect(within(notifications()).getByText('Click me')).toBeVisible();
  });

  it('shows recent activity and the week', async () => {
    await renderActivity();

    const recent = screen.getByRole('region', { name: 'Recent activity' });
    expect(within(recent).getAllByRole('listitem')[0]).toHaveTextContent(
      'Completed Episode 2: Nuevos amigos.',
    );
    expect(within(recent).getByText(/Reviewed/)).toHaveTextContent('Reviewed 12 vocabulary words.');

    const week = screen.getByRole('region', { name: 'Activity overview (last 7 days)' });
    expect(within(week).getByText('Words learned')).toBeVisible();
    expect(within(week).getByText('+8%')).toBeVisible();
    const table = within(week).getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(8);
    expect(within(table).getAllByRole('row').at(-1)).toHaveTextContent('26');
  });

  it('is translated, with Russian plural forms', async () => {
    await i18next.changeLanguage('ru');
    renderApp('/activity');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Мой аккаунт Уведомления и активность',
      }),
    ).toBeVisible();
    expect(screen.getByText(/Повторено/)).toHaveTextContent('Повторено 12 слов.');
    expect(screen.getByText('Слов выучено')).toBeVisible();
  });
});
