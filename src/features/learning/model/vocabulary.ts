import type { Vocabulary, Word } from '../api/schemas';

/** Which words the vocabulary screen shows; kept in the `list` search param. */
export type WordList =
  { kind: 'review' } | { kind: 'all' } | { kind: 'saved' } | { kind: 'show'; showId: string };

const SHOW_PREFIX = 'show:';

/**
 * Reads the `list` search param. Unknown values fall back to today's review, or to all words when a
 * specific word was asked for (`?term=`), so a deep link always lands on that word.
 */
export function parseWordList(value: string | null, hasTerm = false): WordList {
  if (value === 'review' || value === 'all' || value === 'saved') return { kind: value };
  if (value?.startsWith(SHOW_PREFIX) && value.length > SHOW_PREFIX.length) {
    return { kind: 'show', showId: value.slice(SHOW_PREFIX.length) };
  }
  return hasTerm ? { kind: 'all' } : { kind: 'review' };
}

export function wordListParam(list: WordList): string {
  return list.kind === 'show' ? `${SHOW_PREFIX}${list.showId}` : list.kind;
}

export const sameList = (a: WordList, b: WordList) => wordListParam(a) === wordListParam(b);

/** The words in `list`; today's review keeps the server's review order. */
export function wordsIn(vocabulary: Vocabulary, list: WordList): Word[] {
  switch (list.kind) {
    case 'review': {
      const byId = new Map(vocabulary.words.map((word) => [word.id, word]));
      return vocabulary.queue.flatMap((id) => byId.get(id) ?? []);
    }
    case 'all':
      return vocabulary.words;
    case 'saved':
      return vocabulary.words.filter((word) => word.saved);
    case 'show':
      return vocabulary.words.filter((word) => word.source?.showId === list.showId);
  }
}

export interface Collection {
  list: WordList;
  count: number;
  /** Show title for series collections. */
  title?: string;
}

/** The collections in the side navigation: review, all, one per series, saved. */
export function collections(vocabulary: Vocabulary): Collection[] {
  const shows = new Map<string, { title: string; count: number }>();
  for (const { source } of vocabulary.words) {
    if (!source) continue;
    const show = shows.get(source.showId) ?? { title: source.showTitle, count: 0 };
    show.count += 1;
    shows.set(source.showId, show);
  }
  return [
    { list: { kind: 'review' }, count: vocabulary.queue.length },
    { list: { kind: 'all' }, count: vocabulary.words.length },
    ...[...shows].map(([showId, show]) => ({
      list: { kind: 'show', showId } as const,
      count: show.count,
      title: show.title,
    })),
    { list: { kind: 'saved' }, count: vocabulary.words.filter((word) => word.saved).length },
  ];
}

/** How many words come up on each of the next review days, soonest first. */
export function upcomingReviews(words: readonly Word[], limit = 3) {
  const byDay = new Map<number, number>();
  for (const { dueInDays } of words) {
    if (dueInDays > 0) byDay.set(dueInDays, (byDay.get(dueInDays) ?? 0) + 1);
  }
  return [...byDay]
    .sort(([a], [b]) => a - b)
    .slice(0, limit)
    .map(([inDays, count]) => ({ inDays, count }));
}

/** "in 3 days" / "через 3 дня"; `auto` turns 1 into "tomorrow". */
export function formatInDays(days: number, locale: string, numeric: 'auto' | 'always' = 'auto') {
  return new Intl.RelativeTimeFormat(locale, { numeric }).format(days, 'day');
}
