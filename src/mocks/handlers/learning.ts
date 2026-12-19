import { delay, http, HttpResponse, type JsonBodyType } from 'msw';
import { db } from '@/mocks/db';
import { api } from './api';
import { localize, requestLocale } from './localize';

/*
 * Vocabulary review and learning progress. The schedule is a simplified spaced-repetition model
 * counted in whole days; the real backend owns the algorithm and the calendar.
 */

const RATINGS = ['again', 'hard', 'good', 'easy'] as const;
type Rating = (typeof RATINGS)[number];

const unauthenticated = () => HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });
const notFound = () => HttpResponse.json({ detail: 'Not found' }, { status: 404 });

const isRating = (value: unknown): value is Rating =>
  typeof value === 'string' && (RATINGS as readonly string[]).includes(value);

/** Days until the next review for each answer, given the current interval. */
function intervals(intervalDays: number): Record<Rating, number> {
  return {
    again: 0,
    hard: Math.max(1, Math.round(intervalDays * 1.2)),
    good: Math.max(3, Math.round(intervalDays * 2.5)),
    easy: Math.max(7, Math.round(intervalDays * 4)),
  };
}

function schedule(wordId: string) {
  return db.learning.schedule.get(wordId) ?? { intervalDays: 1, dueInDays: 1 };
}

const showTitle = (showId: string) =>
  db.catalog.shows.find((show) => show.id === showId)?.title ?? showId;

/** Every word in the learner's deck: the scripted episode's terms plus episode 1's words. */
function deck() {
  const { extraWords } = db.learning;
  const sources = [
    { showId: 'la-nueva-vida', episodeId: 's1e2', words: db.episodes.content.terms },
    extraWords,
  ];
  return sources.flatMap(({ showId, episodeId, words }) =>
    words.map((word) => {
      const { intervalDays, dueInDays } = schedule(word.id);
      return {
        ...word,
        imageUrl: db.learning.images[word.id] ?? null,
        audioUrl: null,
        source: { showId, showTitle: showTitle(showId), episodeId },
        saved: db.vocabulary.has(word.id),
        dueInDays,
        intervals: intervals(intervalDays),
      };
    }),
  );
}

function vocabulary(request: Request): JsonBodyType {
  return {
    contentLanguage: 'es-ES',
    backdropUrl:
      db.catalog.shows.find((show) => show.id === db.catalog.continueWatching?.showId)
        ?.heroImageUrl ?? null,
    reviewedToday: db.learning.reviewedToday,
    queue: db.learning.queue.filter((id) => schedule(id).dueInDays === 0),
    words: localize(deck(), requestLocale(request)),
  };
}

const LEARNED_INTERVAL_DAYS = 3;
const ratio = (done: number, total: number) => (total === 0 ? 0 : done / total);

function progress() {
  const words = deck();
  const learned = words.filter((word) => schedule(word.id).intervalDays >= LEARNED_INTERVAL_DAYS);
  const resume = db.catalog.continueWatching;
  const show = db.catalog.shows.find((candidate) => candidate.id === resume?.showId);
  const season = show?.seasons[0];
  const fraction = (episodeId: string) =>
    show ? (db.catalog.progress.get(`${show.id}/${episodeId}`) ?? 0) : 0;
  const currentIndex = season?.episodes.findIndex((episode) => fraction(episode.id) < 1) ?? -1;
  const episodes =
    season?.episodes.map((episode, index) => ({
      id: episode.id,
      number: episode.number,
      title: episode.title,
      status:
        fraction(episode.id) >= 1 ? 'completed' : index === currentIndex ? 'current' : 'upcoming',
    })) ?? [];
  const completed = episodes.filter((episode) => episode.status === 'completed').length;
  const current = currentIndex >= 0 ? season?.episodes[currentIndex] : undefined;
  const { grammar, skills, streakDays, conversations, achievements } = db.learning.progress;

  const ratios = [
    ratio(completed, episodes.length),
    ratio(learned.length, words.length),
    ratio(grammar.done, grammar.total),
  ];
  const reached = { episodes: completed, conversations, words: learned.length };

  return {
    contentLanguage: show?.contentLanguage ?? 'es-ES',
    series:
      show && season
        ? {
            showId: show.id,
            title: show.title,
            seasonNumber: season.number,
            imageUrl: show.heroImageUrl,
            episodes,
          }
        : null,
    overall: Math.round((ratios.reduce((sum, value) => sum + value, 0) / ratios.length) * 100),
    totals: {
      episodes: { done: completed, total: episodes.length },
      words: { done: learned.length, total: words.length },
      grammar,
    },
    streakDays,
    skills: { ...skills, vocabulary: Math.round(ratio(learned.length, words.length) * 100) },
    achievements: achievements.map((achievement) => ({
      ...achievement,
      kind: achievement.kind as keyof typeof reached,
      earned: reached[achievement.kind as keyof typeof reached] >= achievement.target,
    })),
    nextGoal:
      show && current
        ? {
            showId: show.id,
            episodeId: current.id,
            number: current.number,
            title: current.title,
            imageUrl: current.thumbnailUrl,
          }
        : null,
  };
}

export const learningHandlers = [
  http.get(api('/me/vocabulary'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    return HttpResponse.json(vocabulary(request));
  }),

  http.post(api('/me/vocabulary/:wordId/reviews'), async ({ request, params }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const wordId = String(params.wordId);
    if (!deck().some((word) => word.id === wordId)) return notFound();
    const { rating } = (await request.json()) as { rating?: unknown };
    if (!isRating(rating)) {
      return HttpResponse.json(
        {
          detail: [{ loc: ['body', 'rating'], msg: 'Input should be a rating', type: 'enum' }],
        },
        { status: 422 },
      );
    }

    const current = schedule(wordId);
    const queue = db.learning.queue.filter((id) => id !== wordId);
    if (rating === 'again') {
      db.learning.schedule.set(wordId, { intervalDays: 1, dueInDays: 0 });
      queue.push(wordId);
    } else {
      const next = intervals(current.intervalDays)[rating];
      db.learning.schedule.set(wordId, { intervalDays: next, dueInDays: next });
      if (current.dueInDays === 0) db.learning.reviewedToday += 1;
    }
    db.learning.queue = queue;
    return HttpResponse.json(vocabulary(request));
  }),

  http.get(api('/me/progress'), async () => {
    await delay();
    if (!db.session.user) return unauthenticated();
    return HttpResponse.json(progress());
  }),
];
