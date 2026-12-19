import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { clamp } from '../model/playback';

const TICK_MS = 250;

interface PlaybackOptions {
  durationSeconds: number;
  startAt: number;
  /** The `<video>` element when the episode has a video; otherwise a clock drives playback. */
  videoRef: RefObject<HTMLVideoElement | null>;
  hasVideo: boolean;
}

/**
 * Playback state for the player. With a video, the element is the source of truth and this
 * mirrors its events. Without one (the mock backend, content still encoding), a simulated clock
 * advances over the poster, so subtitles, seeking and the rest of the player behave the same.
 */
export function usePlayback({ durationSeconds, startAt, videoRef, hasVideo }: PlaybackOptions) {
  const [time, setTime] = useState(startAt);
  const [playing, setPlaying] = useState(false);
  const [rate, setRateState] = useState(1);
  const [muted, setMutedState] = useState(false);
  const timeRef = useRef(startAt);
  useEffect(() => {
    timeRef.current = time;
  }, [time]);

  const ended = time >= durationSeconds;

  // Simulated clock.
  useEffect(() => {
    if (hasVideo || !playing) return;
    const id = window.setInterval(() => {
      setTime((current) => {
        const next = Math.min(current + (TICK_MS / 1000) * rate, durationSeconds);
        if (next >= durationSeconds) setPlaying(false);
        return next;
      });
    }, TICK_MS);
    return () => {
      window.clearInterval(id);
    };
  }, [hasVideo, playing, rate, durationSeconds]);

  // Real video: mirror the element.
  useEffect(() => {
    const video = videoRef.current;
    if (!hasVideo || !video) return;
    video.currentTime = timeRef.current;
    const sync = () => {
      setTime(video.currentTime);
    };
    const onPlay = () => {
      setPlaying(true);
    };
    const onPause = () => {
      setPlaying(false);
    };
    video.addEventListener('timeupdate', sync);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onPause);
    return () => {
      video.removeEventListener('timeupdate', sync);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onPause);
    };
  }, [hasVideo, videoRef]);

  const play = useCallback(() => {
    if (hasVideo) {
      void videoRef.current?.play();
      return;
    }
    // Replaying from the end starts over.
    if (timeRef.current >= durationSeconds) setTime(0);
    setPlaying(true);
  }, [durationSeconds, hasVideo, videoRef]);

  const pause = useCallback(() => {
    if (hasVideo) videoRef.current?.pause();
    else setPlaying(false);
  }, [hasVideo, videoRef]);

  const seek = useCallback(
    (seconds: number) => {
      const next = clamp(seconds, 0, durationSeconds);
      if (hasVideo && videoRef.current) videoRef.current.currentTime = next;
      setTime(next);
      if (next >= durationSeconds) setPlaying(false);
    },
    [durationSeconds, hasVideo, videoRef],
  );

  const setRate = useCallback(
    (value: number) => {
      if (videoRef.current) videoRef.current.playbackRate = value;
      setRateState(value);
    },
    [videoRef],
  );

  const setMuted = useCallback(
    (value: boolean) => {
      if (videoRef.current) videoRef.current.muted = value;
      setMutedState(value);
    },
    [videoRef],
  );

  return { time, playing, ended, rate, muted, play, pause, seek, setRate, setMuted, timeRef };
}
