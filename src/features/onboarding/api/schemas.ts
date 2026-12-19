import { z } from 'zod';
import { assetUrlSchema, cefrLevelSchema, languageTagSchema } from '@/shared/api/schemas';

/** Levels a learner can pick for themselves; "B2" is shown as "B2+". */
export const STARTING_LEVELS = ['A1', 'A2', 'B1', 'B2'] as const;
export const startingLevelSchema = z.enum(STARTING_LEVELS);

export const LEARNING_GOALS = ['speak', 'understand', 'travel'] as const;
export const learningGoalSchema = z.enum(LEARNING_GOALS);
export type LearningGoal = z.infer<typeof learningGoalSchema>;

export const DAILY_MINUTES = [5, 10, 15, 20] as const;

/** `GET/PATCH /me/learning-profile`. Fields are null until the learner chooses. */
export const learningProfileSchema = z.object({
  targetLanguage: languageTagSchema,
  level: cefrLevelSchema.nullable(),
  /** Whether `level` was picked by the learner or measured by the voice assessment. */
  levelSource: z.enum(['self', 'assessment']).nullable(),
  goal: learningGoalSchema.nullable(),
  interests: z.array(z.string()),
  dailyMinutes: z.number().int().positive().nullable(),
});
export type LearningProfile = z.infer<typeof learningProfileSchema>;
export type LearningProfileUpdate = Partial<
  Pick<LearningProfile, 'targetLanguage' | 'level' | 'goal' | 'interests' | 'dailyMinutes'>
>;

/** `GET /onboarding/options`: what the backend offers; labels are localised content. */
export const onboardingOptionsSchema = z.object({
  backdropUrl: assetUrlSchema,
  languages: z.array(z.object({ tag: languageTagSchema })).min(1),
  interests: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })),
});

/** `GET /onboarding/voice-assessment`: the short conversation the learner answers. */
export const voiceAssessmentSchema = z.object({
  speaker: z.object({ name: z.string().min(1), portraitUrl: assetUrlSchema }),
  lang: languageTagSchema,
  prompts: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(1),
        audioUrl: assetUrlSchema.nullable(),
      }),
    )
    .min(1),
});

export const assessmentResultSchema = z.object({ level: cefrLevelSchema });

export type VoiceAnswer = { promptId: string } & ({ audio: Blob } | { text: string });
