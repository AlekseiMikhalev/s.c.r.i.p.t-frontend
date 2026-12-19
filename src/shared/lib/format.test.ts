import { describe, expect, it } from 'vitest';
import { formatLevelRange, languageName, minutesLeft } from './format';

describe('formatLevelRange', () => {
  it('collapses single-level ranges', () => {
    expect(formatLevelRange({ min: 'A1', max: 'A2' })).toBe('A1–A2');
    expect(formatLevelRange({ min: 'B1', max: 'B1' })).toBe('B1');
  });
});

describe('languageName', () => {
  it('names the language in the UI language', () => {
    expect(languageName('es-ES', 'en')).toBe('Spanish (Spain)');
    expect(languageName('es-ES', 'ru')).toBe('Испанский (Испания)');
  });

  it('gives the bare, sentence-cased name for use inside text', () => {
    expect(languageName('es-ES', 'en', { inSentence: true })).toBe('Spanish');
    expect(languageName('es-ES', 'ru', { inSentence: true })).toBe('испанский');
  });
});

describe('minutesLeft', () => {
  it('rounds the remaining time and never shows zero while unfinished', () => {
    expect(minutesLeft(44, 0.2)).toBe(35);
    expect(minutesLeft(44, 0.999)).toBe(1);
    expect(minutesLeft(44, 1)).toBe(0);
  });
});
