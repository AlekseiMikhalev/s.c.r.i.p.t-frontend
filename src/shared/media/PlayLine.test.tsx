import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlayLine } from './PlayLine';

class FakeUtterance {
  lang = '';
  onend: (() => void) | null = null;
  readonly text: string;
  constructor(text: string) {
    this.text = text;
  }
}

afterEach(() => {
  // Unmount while the stubs still exist: unmounting cancels speech.
  cleanup();
  vi.unstubAllGlobals();
});

describe('PlayLine', () => {
  it('speaks the line with speech synthesis when there is no recording', async () => {
    const synth = { speak: vi.fn(), cancel: vi.fn() };
    vi.stubGlobal('speechSynthesis', synth);
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    const user = userEvent.setup();
    render(<PlayLine text="¡Hola!" lang="es-ES" audioUrl={null} label="Play Alba’s line" />);
    const button = screen.getByRole('button', { name: 'Play Alba’s line' });

    await user.click(button);
    const utterance = synth.speak.mock.calls[0]?.[0] as FakeUtterance;
    expect(utterance).toMatchObject({ text: '¡Hola!', lang: 'es-ES' });
    expect(button).toHaveAttribute('aria-pressed', 'true');

    await user.click(button);
    expect(synth.cancel).toHaveBeenCalled();
    expect(button).toHaveAttribute('aria-pressed', 'false');
  });

  it('plays the recording when there is one', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    const user = userEvent.setup();
    render(<PlayLine text="¡Hola!" lang="es-ES" audioUrl="/audio/hola.mp3" label="Play" />);

    await user.click(screen.getByRole('button', { name: 'Play' }));

    expect(play).toHaveBeenCalled();
  });

  it('is disabled when the line cannot be played at all', () => {
    render(<PlayLine text="¡Hola!" lang="es-ES" audioUrl={null} label="Play" />);
    expect(screen.getByRole('button', { name: 'Play' })).toBeDisabled();
  });
});
