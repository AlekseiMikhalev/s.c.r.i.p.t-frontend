import { act, renderHook } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePlayback } from './usePlayback';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function renderPlayback(startAt = 0) {
  return renderHook(() =>
    usePlayback({
      durationSeconds: 10,
      startAt,
      videoRef: createRef<HTMLVideoElement>(),
      hasVideo: false,
    }),
  );
}

describe('usePlayback (simulated clock)', () => {
  it('advances while playing, at the chosen rate', () => {
    const { result } = renderPlayback();

    act(() => {
      result.current.play();
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.time).toBeCloseTo(2);

    act(() => {
      result.current.setRate(1.25);
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.time).toBeCloseTo(4.5);

    act(() => {
      result.current.pause();
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.time).toBeCloseTo(4.5);
  });

  it('stops at the end and starts over when played again', () => {
    const { result } = renderPlayback(9);

    act(() => {
      result.current.play();
    });
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.time).toBe(10);
    expect(result.current.ended).toBe(true);
    expect(result.current.playing).toBe(false);

    act(() => {
      result.current.play();
    });
    expect(result.current.time).toBe(0);
    expect(result.current.playing).toBe(true);
  });

  it('clamps seeking to the episode', () => {
    const { result } = renderPlayback(5);

    act(() => {
      result.current.seek(-3);
    });
    expect(result.current.time).toBe(0);
    act(() => {
      result.current.seek(99);
    });
    expect(result.current.time).toBe(10);
  });

  it('mirrors a real video element', () => {
    const video = document.createElement('video');
    const play = vi.spyOn(video, 'play').mockResolvedValue();
    const videoRef = { current: video };
    const { result } = renderHook(() =>
      usePlayback({ durationSeconds: 10, startAt: 3, videoRef, hasVideo: true }),
    );
    expect(video.currentTime).toBe(3);

    act(() => {
      result.current.play();
    });
    expect(play).toHaveBeenCalled();
    act(() => {
      video.dispatchEvent(new Event('play'));
      video.currentTime = 4;
      video.dispatchEvent(new Event('timeupdate'));
    });
    expect(result.current.playing).toBe(true);
    expect(result.current.time).toBe(4);

    act(() => {
      result.current.setRate(0.75);
      result.current.setMuted(true);
      video.dispatchEvent(new Event('pause'));
    });
    expect(video.playbackRate).toBe(0.75);
    expect(video.muted).toBe(true);
    expect(result.current.playing).toBe(false);
  });
});
