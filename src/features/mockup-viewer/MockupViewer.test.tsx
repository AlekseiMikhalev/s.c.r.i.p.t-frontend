import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/render';

/** Renders the app and waits for the session loader to let the viewer mount. */
async function renderViewer(path: string) {
  const result = renderApp(path);
  await screen.findByRole('main');
  return result;
}

describe('MockupViewer', () => {
  it('renders the mockup for the current route', async () => {
    await renderViewer('/home');

    expect(screen.getByRole('main', { name: 'Home, screen 5 of 19' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /^Home —/ })).toHaveAttribute(
      'src',
      '/images/mockups/05-home.webp',
    );
    expect(screen.getByText('05 / 19')).toBeInTheDocument();
  });

  it('navigates with the previous and next buttons', async () => {
    const { user, router } = await renderViewer('/home');

    await user.click(screen.getByRole('button', { name: 'Next screen' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/explore');
    });

    await user.click(screen.getByRole('button', { name: 'Previous screen' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/home');
    });
  });

  it('disables previous on the first screen', async () => {
    await renderViewer('/');
    expect(screen.getByRole('button', { name: 'Previous screen' })).toBeDisabled();
  });

  it('disables next on the last screen', async () => {
    await renderViewer('/activity');
    expect(screen.getByRole('button', { name: 'Next screen' })).toBeDisabled();
  });

  it('navigates with the arrow keys', async () => {
    const { user, router } = await renderViewer('/home');

    await user.keyboard('{ArrowRight}');
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/explore');
    });

    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/voice');
    });
  });

  it('moves exactly one screen per key press, even when pressed rapidly', async () => {
    const { user, router } = await renderViewer('/home');

    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}{ArrowLeft}');
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/show'); // 05 → 08 → 07
    });
  });

  it('ignores arrow keys with modifiers held', async () => {
    const { user, router } = await renderViewer('/home');

    await user.keyboard('{Alt>}{ArrowRight}{/Alt}');
    expect(router.state.location.pathname).toBe('/home');
  });

  it('jumps to a screen chosen in the picker', async () => {
    const { user, router } = await renderViewer('/home');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Choose screen' }), '/recap');
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/recap');
    });
  });

  it('redirects unknown routes to Home', async () => {
    const { router } = await renderViewer('/does-not-exist');
    expect(router.state.location.pathname).toBe('/home');
  });

  it('switches the interface language', async () => {
    const { user } = await renderViewer('/home');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Interface language' }), 'ru');

    expect(await screen.findByRole('button', { name: 'Следующий экран' })).toBeInTheDocument();
    expect(screen.getByRole('main', { name: 'Home, экран 5 из 19' })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('ru');
  });
});
