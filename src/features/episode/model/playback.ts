import type { Cue } from '../api/schemas';

/** `mm:ss`, or `h:mm:ss` from an hour. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** The cue on screen at `time`, if any. Cues are sorted and don't overlap. */
export function cueAt(cues: readonly Cue[], time: number): Cue | undefined {
  return cues.find((cue) => cue.startSeconds <= time && time < cue.endSeconds);
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** A `?t=` start time from a link (e.g. a key moment), if it is a usable number of seconds. */
export function parseStartTime(value: string | null, duration: number): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  return clamp(Number(value), 0, duration);
}

export type SubtitleMode = 'original' | 'both' | 'off';
export const SUBTITLE_MODES: readonly SubtitleMode[] = ['both', 'original', 'off'];
export const PLAYBACK_RATES = [0.75, 1, 1.25] as const;
