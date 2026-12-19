import type { LevelRange } from '@/shared/api/schemas';

/** "A1–A2", or "A2" when the range is a single level. */
export function formatLevelRange({ min, max }: LevelRange): string {
  return min === max ? min : `${min}–${max}`;
}

/**
 * The language's name in the UI language: `es-ES` → "Spanish (Spain)" / "Испанский (Испания)".
 * `inSentence` drops the region and keeps the locale's own casing ("испанский").
 */
export function languageName(tag: string, uiLocale: string, { inSentence = false } = {}): string {
  const code = inSentence ? (tag.split('-')[0] ?? tag) : tag;
  const name =
    new Intl.DisplayNames([uiLocale], { type: 'language', languageDisplay: 'standard' }).of(code) ??
    code;
  return inSentence ? name : name.charAt(0).toLocaleUpperCase(uiLocale) + name.slice(1);
}

/** Whole minutes still to watch, never below one while unfinished. */
export function minutesLeft(durationMinutes: number, progress: number): number {
  if (progress >= 1) return 0;
  return Math.max(1, Math.round(durationMinutes * (1 - progress)));
}
