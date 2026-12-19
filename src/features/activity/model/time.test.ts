import { describe, expect, it } from 'vitest';
import { formatAgo, formatWhen, weekday } from './time';

const now = new Date(2026, 11, 18, 20, 0).getTime();
const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

describe('formatAgo', () => {
  it('uses the largest whole unit', () => {
    expect(formatAgo(minutesAgo(0), 'en', now)).toBe('1m ago');
    expect(formatAgo(minutesAgo(120), 'en', now)).toBe('2h ago');
    expect(formatAgo(minutesAgo(3 * 24 * 60), 'en', now)).toBe('3d ago');
  });
});

describe('formatWhen', () => {
  it('names today and yesterday, then the date', () => {
    expect(formatWhen(minutesAgo(96), 'en', now)).toBe('Today, 6:24 PM');
    expect(formatWhen(minutesAgo(24 * 60), 'en', now)).toBe('Yesterday, 8:00 PM');
    expect(formatWhen(minutesAgo(24 * 60), 'ru', now)).toBe('Вчера, 20:00');
    expect(formatWhen(minutesAgo(3 * 24 * 60), 'en', now)).toBe('Dec 15, 8:00 PM');
  });
});

describe('weekday', () => {
  it('names the day of an ISO date', () => {
    expect(weekday('2026-12-14', 'en')).toBe('Mon');
  });
});
