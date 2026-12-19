import { z } from 'zod';

const count = z.number().int().nonnegative();
const percent = z.number().int().min(0).max(100);

export const RATINGS = ['again', 'hard', 'good', 'easy'] as const;
export const ratingSchema = z.enum(RATINGS);
export type Rating = z.infer<typeof ratingSchema>;

export const wordSchema = z.object({
  id: z.string().min(1),
  term: z.string().min(1),
  partOfSpeech: z.string(),
  meaning: z.string(),
  example: z.object({ text: z.string(), translation: z.string() }),
  imageUrl: z.string().nullable(),
  audioUrl: z.string().nullable(),
  /** Where the learner met the word. */
  source: z.object({ showId: z.string(), showTitle: z.string(), episodeId: z.string() }).nullable(),
  saved: z.boolean(),
  /** 0 = due today. */
  dueInDays: count,
  /** Days until the next review for each answer; 0 = again later today. */
  intervals: z.object({ again: count, hard: count, good: count, easy: count }),
});
export type Word = z.infer<typeof wordSchema>;

export const vocabularySchema = z.object({
  contentLanguage: z.string(),
  /** Ambient background: art from the series the learner is studying. */
  backdropUrl: z.string().nullable(),
  reviewedToday: count,
  /** Ids of the words due today, in review order. */
  queue: z.array(z.string()),
  words: z.array(wordSchema),
});
export type Vocabulary = z.infer<typeof vocabularySchema>;

const ratioSchema = z.object({ done: count, total: count });

export const EPISODE_STATUSES = ['completed', 'current', 'upcoming'] as const;

export const progressSchema = z.object({
  contentLanguage: z.string(),
  series: z
    .object({
      showId: z.string(),
      title: z.string(),
      seasonNumber: z.number().int().positive(),
      imageUrl: z.string(),
      episodes: z.array(
        z.object({
          id: z.string(),
          number: z.number().int().positive(),
          title: z.string(),
          status: z.enum(EPISODE_STATUSES),
        }),
      ),
    })
    .nullable(),
  overall: percent,
  totals: z.object({ episodes: ratioSchema, words: ratioSchema, grammar: ratioSchema }),
  streakDays: count,
  skills: z.object({
    comprehension: percent,
    speaking: percent,
    vocabulary: percent,
    grammar: percent,
  }),
  achievements: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['episodes', 'conversations', 'words']),
      target: z.number().int().positive(),
      earned: z.boolean(),
    }),
  ),
  nextGoal: z
    .object({
      showId: z.string(),
      episodeId: z.string(),
      number: z.number().int().positive(),
      title: z.string(),
      imageUrl: z.string(),
    })
    .nullable(),
});
export type Progress = z.infer<typeof progressSchema>;
