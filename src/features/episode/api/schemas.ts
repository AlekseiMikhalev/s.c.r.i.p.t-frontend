import { z } from 'zod';
import { assetUrlSchema, languageTagSchema, levelRangeSchema } from '@/shared/api/schemas';

/*
 * Episode contracts. Story text (lines, titles, options) is in the content language
 * (`contentLanguage`); explanations and translations come back in the UI language.
 */

/** The four stages of an episode after the briefing, in order. */
export const JOURNEY_STEPS = ['watch', 'practice', 'decide', 'recap'] as const;
export const journeyStepSchema = z.enum(JOURNEY_STEPS);
export type JourneyStep = z.infer<typeof journeyStepSchema>;

const idSchema = z.string().min(1);

/** A line someone says: original text, its translation, and a recording when there is one. */
export const lineSchema = z.object({
  text: z.string().min(1),
  translation: z.string(),
  audioUrl: assetUrlSchema.nullable(),
});
export type Line = z.infer<typeof lineSchema>;

export const characterSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  role: z.string(),
  level: levelRangeSchema,
  bio: z.string(),
  portraitUrl: assetUrlSchema,
  /** "As Alba, you will…" */
  promises: z.array(z.string()),
});

/** `GET /shows/{id}/characters` */
export const castSchema = z.object({
  contentLanguage: languageTagSchema,
  selectedCharacterId: idSchema.nullable(),
  characters: z.array(characterSchema).min(1),
});

export const termSchema = z.object({
  id: idSchema,
  term: z.string().min(1),
  partOfSpeech: z.string(),
  meaning: z.string(),
  example: z.object({ text: z.string(), translation: z.string() }),
});
export type Term = z.infer<typeof termSchema>;

const episodeRefSchema = z.object({
  id: idSchema,
  number: z.number().int().positive(),
  title: z.string(),
  summary: z.string(),
  imageUrl: assetUrlSchema,
});

/** `GET /shows/{id}/episodes/{id}`: briefing, plus what every episode screen's header needs. */
export const episodeDetailSchema = z.object({
  show: z.object({ id: idSchema, title: z.string(), heroImageUrl: assetUrlSchema }),
  contentLanguage: languageTagSchema,
  id: idSchema,
  seasonNumber: z.number().int().positive(),
  number: z.number().int().positive(),
  title: z.string(),
  /** One-line synopsis in the content language. */
  synopsis: z.string(),
  /** Longer summary in the UI language. */
  summary: z.string(),
  level: levelRangeSchema,
  durationMinutes: z.number().positive(),
  topic: z.string(),
  objectives: z.array(z.string()),
  keyMoments: z.array(z.object({ atSeconds: z.number().nonnegative(), title: z.string() })),
  vocabulary: z.array(termSchema),
  grammarFocus: z.object({
    title: z.string(),
    explanation: z.string(),
    examples: z.array(z.object({ text: z.string(), translation: z.string() })),
  }),
  character: z.object({ id: idSchema, name: z.string() }).nullable(),
  completedSteps: z.array(journeyStepSchema),
  nextEpisode: episodeRefSchema.nullable(),
});
export type EpisodeDetail = z.infer<typeof episodeDetailSchema>;

/** A subtitle cue. Words that are vocabulary terms carry `termId` and are clickable. */
export const cueSchema = z.object({
  id: idSchema,
  startSeconds: z.number().nonnegative(),
  endSeconds: z.number().positive(),
  speaker: z.string(),
  tokens: z.array(z.object({ text: z.string(), termId: idSchema.optional() })).min(1),
  translation: z.string(),
});
export type Cue = z.infer<typeof cueSchema>;

/** `GET …/script`: what the player needs. `videoUrl` is null until the video is encoded. */
export const scriptSchema = z.object({
  durationSeconds: z.number().positive(),
  videoUrl: assetUrlSchema.nullable(),
  posterUrl: assetUrlSchema,
  cues: z.array(cueSchema),
  terms: z.array(termSchema),
  savedTermIds: z.array(idSchema),
  /** Where the learner stopped last time. */
  resumeAtSeconds: z.number().nonnegative(),
});

const supportTabSchema = z.object({
  title: z.string(),
  body: z.string(),
  examples: z.array(z.object({ text: z.string(), translation: z.string() })),
});

export const practiceTurnSchema = z.object({
  id: idSchema,
  speaker: z.string(),
  line: lineSchema,
  suggestions: z.array(z.object({ text: z.string(), translation: z.string() })),
  support: z.object({
    hint: supportTabSchema,
    explain: supportTabSchema,
    practice: supportTabSchema,
  }),
});
export type PracticeTurn = z.infer<typeof practiceTurnSchema>;

/** `GET …/practice` */
export const practiceSchema = z.object({
  sceneImageUrl: assetUrlSchema,
  turns: z.array(practiceTurnSchema).min(1),
});

/** `POST …/practice/{turnId}/answers` */
export const feedbackSchema = z.object({
  verdict: z.enum(['great', 'almost', 'retry']),
  transcript: z.string(),
  translation: z.string(),
  title: z.string(),
  body: z.string(),
});

export const decisionOptionSchema = z.object({
  id: idSchema,
  title: z.string(),
  description: z.string(),
  icon: z.enum(['mountain', 'city', 'people', 'heart']),
  outcomeTitle: z.string(),
  outcomes: z.array(z.string()).max(3),
  imageUrl: assetUrlSchema,
});
export type DecisionOption = z.infer<typeof decisionOptionSchema>;

/** `GET …/decision` */
export const decisionSchema = z.object({
  sceneImageUrl: assetUrlSchema,
  speaker: z.string(),
  line: lineSchema,
  title: z.string(),
  context: z.string(),
  question: z.string(),
  options: z.array(decisionOptionSchema).min(2),
  chosenOptionId: idSchema.nullable(),
});

const percentSchema = z.number().min(0).max(100);

/** `GET …/recap` */
export const recapSchema = z.object({
  story: z.string(),
  mastery: percentSchema,
  masteryNote: z.string(),
  learned: z.object({
    vocabularyCount: z.number().int().nonnegative(),
    vocabularySample: z.array(z.string()),
    grammar: z.string(),
    communication: z.string(),
  }),
  performance: z.object({
    comprehension: percentSchema,
    speaking: percentSchema,
    vocabularyGrammar: percentSchema,
  }),
  takeaways: z.array(z.string()),
});

export const completedStepsSchema = z.object({ completedSteps: z.array(journeyStepSchema) });
