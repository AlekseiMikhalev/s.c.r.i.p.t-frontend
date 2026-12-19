import { afterEach, describe, expect, it, vi } from 'vitest';
import { detectLocale, matchLocale, persistLocale } from './locales';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('matchLocale', () => {
  it('picks the first supported language, ignoring region and case', () => {
    expect(matchLocale(['de-DE', 'RU-ru', 'en'])).toBe('ru');
    expect(matchLocale(['en-GB'])).toBe('en');
  });

  it('falls back to English', () => {
    expect(matchLocale(['de', 'fr'])).toBe('en');
    expect(matchLocale([])).toBe('en');
  });
});

describe('detectLocale', () => {
  it('prefers the saved choice over the browser languages', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US']);
    persistLocale('ru');
    expect(detectLocale()).toBe('ru');
  });

  it('uses the browser languages when nothing valid is saved', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ru-RU']);
    localStorage.setItem('script:ui-locale', 'xx');
    expect(detectLocale()).toBe('ru');
  });

  it('works when storage is unavailable', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ru']);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(() => {
      persistLocale('en');
    }).not.toThrow();
    expect(detectLocale()).toBe('ru');
  });
});
