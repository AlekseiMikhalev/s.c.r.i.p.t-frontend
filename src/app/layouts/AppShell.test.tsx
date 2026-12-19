import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import { renderApp } from '@/test/render';

async function renderShell(path = '/home') {
  const result = renderApp(path);
  await screen.findByRole('navigation', { name: 'Main' });
  return result;
}

describe('AppShell', () => {
  it('marks the current section, including pages inside it', async () => {
    await renderShell('/shows/la-nueva-vida');
    const nav = screen.getByRole('navigation', { name: 'Main' });

    expect(within(nav).getByRole('link', { name: 'Explore' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current');
  });

  it('announces unread notifications on the bell', async () => {
    await renderShell();
    expect(await screen.findByRole('link', { name: 'Notifications, 2 unread' })).toHaveAttribute(
      'href',
      '/activity',
    );
  });

  it('labels the bell plainly when everything is read', async () => {
    db.activity.read = new Set(db.activity.notifications.map((item) => item.id));
    await renderShell();
    expect(await screen.findByRole('link', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('opens and closes the account menu with the keyboard', async () => {
    const { user } = await renderShell();
    const trigger = screen.getByRole('button', { name: 'Account menu for Emma' });

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Profile & settings' })).toBeVisible();

    await user.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
    expect(screen.queryByRole('link', { name: 'Profile & settings' })).not.toBeInTheDocument();
  });

  it('closes the account menu on an outside click', async () => {
    const { user } = await renderShell();
    const trigger = screen.getByRole('button', { name: 'Account menu for Emma' });

    await user.click(trigger);
    await user.click(screen.getByRole('heading', { level: 1 }));

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('signs out and returns to sign-in', async () => {
    const { user, router } = await renderShell();

    await user.click(screen.getByRole('button', { name: 'Account menu for Emma' }));
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/signin');
    });
    expect(db.session.user).toBeNull();
  });

  it('lets keyboard users skip to the content', async () => {
    const { user } = await renderShell();

    await user.tab();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveFocus();
  });
});
