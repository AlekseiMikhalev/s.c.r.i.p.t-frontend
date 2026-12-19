import { describe, expect, it } from 'vitest';
import type { Vocabulary, Word } from '../api/schemas';
import {
  collections,
  formatInDays,
  parseWordList,
  sameList,
  upcomingReviews,
  wordListParam,
  wordsIn,
} from './vocabulary';

const word = (id: string, overrides: Partial<Word> = {}): Word => ({
  id,
  term: id,
  partOfSpeech: 'noun',
  meaning: id,
  example: { text: '', translation: '' },
  imageUrl: null,
  audioUrl: null,
  source: { showId: 'la-nueva-vida', showTitle: 'La Nueva Vida', episodeId: 's1e1' },
  saved: false,
  dueInDays: 0,
  intervals: { again: 0, hard: 1, good: 3, easy: 7 },
  ...overrides,
});

const vocabulary: Vocabulary = {
  contentLanguage: 'es-ES',
  backdropUrl: null,
  reviewedToday: 1,
  queue: ['b', 'a', 'missing'],
  words: [
    word('a'),
    word('b', { saved: true }),
    word('c', { dueInDays: 3, source: null }),
    word('d', {
      dueInDays: 1,
      source: { showId: 'de-viaje', showTitle: 'De Viaje', episodeId: 'x' },
    }),
    word('e', { dueInDays: 3 }),
    word('f', { dueInDays: 9 }),
    word('g', { dueInDays: 12 }),
  ],
};

describe('parseWordList', () => {
  it('reads known lists and series', () => {
    expect(parseWordList('all')).toEqual({ kind: 'all' });
    expect(parseWordList('saved')).toEqual({ kind: 'saved' });
    expect(parseWordList('show:de-viaje')).toEqual({ kind: 'show', showId: 'de-viaje' });
  });

  it('falls back to review, or to all words for a deep link to one word', () => {
    expect(parseWordList(null)).toEqual({ kind: 'review' });
    expect(parseWordList('show:')).toEqual({ kind: 'review' });
    expect(parseWordList('nonsense', true)).toEqual({ kind: 'all' });
  });

  it('round-trips through the search param', () => {
    const list = { kind: 'show', showId: 'de-viaje' } as const;
    expect(parseWordList(wordListParam(list))).toEqual(list);
    expect(sameList(list, { kind: 'all' })).toBe(false);
  });
});

describe('wordsIn', () => {
  it('keeps the review order and skips unknown ids', () => {
    expect(wordsIn(vocabulary, { kind: 'review' }).map((w) => w.id)).toEqual(['b', 'a']);
  });

  it('filters saved words and series', () => {
    expect(wordsIn(vocabulary, { kind: 'saved' }).map((w) => w.id)).toEqual(['b']);
    expect(wordsIn(vocabulary, { kind: 'show', showId: 'de-viaje' }).map((w) => w.id)).toEqual([
      'd',
    ]);
    expect(wordsIn(vocabulary, { kind: 'all' })).toHaveLength(7);
  });
});

describe('collections', () => {
  it('lists review, all, each series and saved with counts', () => {
    expect(collections(vocabulary)).toEqual([
      { list: { kind: 'review' }, count: 3 },
      { list: { kind: 'all' }, count: 7 },
      { list: { kind: 'show', showId: 'la-nueva-vida' }, count: 5, title: 'La Nueva Vida' },
      { list: { kind: 'show', showId: 'de-viaje' }, count: 1, title: 'De Viaje' },
      { list: { kind: 'saved' }, count: 1 },
    ]);
  });
});

describe('upcomingReviews', () => {
  it('groups future reviews by day, soonest first', () => {
    expect(upcomingReviews(vocabulary.words)).toEqual([
      { inDays: 1, count: 1 },
      { inDays: 3, count: 2 },
      { inDays: 9, count: 1 },
    ]);
  });
});

describe('formatInDays', () => {
  it('formats relative days in the UI language', () => {
    expect(formatInDays(1, 'en')).toBe('tomorrow');
    expect(formatInDays(1, 'en', 'always')).toBe('in 1 day');
    expect(formatInDays(3, 'ru')).toBe('через 3 дня');
  });
});
