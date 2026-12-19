import { z } from 'zod';
import {
  assetUrlSchema,
  languageTagSchema,
  levelRangeSchema,
  progressSchema,
} from '@/shared/api/schemas';

export const categorySchema = z.enum(['everyday-life', 'travel', 'relationships', 'work-study']);
export type Category = z.infer<typeof categorySchema>;
export const CATEGORIES = categorySchema.options;

/**
 * Titles are in the content language (`contentLanguage`); taglines, summaries and descriptions
 * come back in the UI language (the API honours `Accept-Language`).
 */
export const showSummarySchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  contentLanguage: languageTagSchema,
  tagline: z.string(),
  imageUrl: assetUrlSchema,
  /** Wide key art for heroes and the featured card. */
  heroImageUrl: assetUrlSchema,
  level: levelRangeSchema,
  categories: z.array(categorySchema),
  featured: z.boolean(),
  episodeCount: z.number().int().nonnegative(),
  firstEpisodeId: z.string().nullable(),
});
export type ShowSummary = z.infer<typeof showSummarySchema>;

export const episodeSchema = z.object({
  id: z.string().min(1),
  number: z.number().int().positive(),
  title: z.string(),
  summary: z.string(),
  durationMinutes: z.number().positive(),
  thumbnailUrl: assetUrlSchema,
  progress: progressSchema,
});
export type Episode = z.infer<typeof episodeSchema>;

export const showDetailSchema = showSummarySchema.extend({
  description: z.string(),
  about: z.string(),
  learningFocus: z.array(z.string()),
  topics: z.string(),
  minutesPerEpisode: z.number().positive(),
  seasons: z.array(
    z.object({ number: z.number().int().positive(), episodes: z.array(episodeSchema) }),
  ),
  inMyLearning: z.boolean(),
});
export type ShowDetail = z.infer<typeof showDetailSchema>;

/** The catalogue for the learner's target language. */
export const showListSchema = z.object({
  language: languageTagSchema,
  shows: z.array(showSummarySchema),
});

export const homeFeedSchema = z.object({
  heroImageUrl: assetUrlSchema,
  learner: z.object({ language: languageTagSchema, level: levelRangeSchema }),
  continueWatching: z
    .object({
      show: showSummarySchema.pick({ id: true, title: true, contentLanguage: true }),
      seasonNumber: z.number().int().positive(),
      episode: episodeSchema,
    })
    .nullable(),
  recommended: z.array(showSummarySchema),
});
export type HomeFeed = z.infer<typeof homeFeedSchema>;
