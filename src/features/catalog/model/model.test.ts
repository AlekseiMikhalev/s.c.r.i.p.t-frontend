import { describe, expect, it } from 'vitest';
import { parseFilters, withFilters } from './filters';
import { nextEpisode } from './nextEpisode';

const episode = (id: string, progress: number) => ({
  id,
  number: Number(id.slice(-1)),
  title: id,
  summary: '',
  durationMinutes: 40,
  thumbnailUrl: '/x.webp',
  progress,
});

describe('parseFilters', () => {
  it('keeps valid values and trims the search', () => {
    expect(parseFilters(new URLSearchParams('category=travel&level=A2&q=%20playa%20'))).toEqual({
      category: 'travel',
      level: 'A2',
      q: 'playa',
    });
  });

  it('drops invalid or empty values', () => {
    expect(
      parseFilters(new URLSearchParams(`category=nope&level=Z1&q=${'x'.repeat(101)}`)),
    ).toEqual({ category: undefined, level: undefined, q: undefined });
    expect(parseFilters(new URLSearchParams('q=%20%20')).q).toBeUndefined();
  });
});

describe('withFilters', () => {
  it('sets and removes keys without touching the others', () => {
    const params = new URLSearchParams('category=travel&tab=x');
    expect(withFilters(params, { category: undefined, level: 'B1' }).toString()).toBe(
      'tab=x&level=B1',
    );
    expect(params.toString()).toBe('category=travel&tab=x');
  });
});

describe('nextEpisode', () => {
  it('continues the first unfinished episode', () => {
    const next = nextEpisode({
      seasons: [{ number: 1, episodes: [episode('e1', 1), episode('e2', 0.4), episode('e3', 0)] }],
    });
    expect(next).toMatchObject({ seasonNumber: 1, mode: 'continue', episode: { id: 'e2' } });
  });

  it('starts the next season when earlier ones are finished', () => {
    const next = nextEpisode({
      seasons: [
        { number: 1, episodes: [episode('e1', 1)] },
        { number: 2, episodes: [episode('e1', 0)] },
      ],
    });
    expect(next).toMatchObject({ seasonNumber: 2, mode: 'start' });
  });

  it('returns null when everything is watched', () => {
    expect(nextEpisode({ seasons: [{ number: 1, episodes: [episode('e1', 1)] }] })).toBeNull();
  });
});
