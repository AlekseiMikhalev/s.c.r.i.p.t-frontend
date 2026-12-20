import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { sessionUserSchema, useSetSession } from '@/features/auth';
import { apiRequest } from '@/shared/api/http';
import {
  assessmentResultSchema,
  type LearningProfileUpdate,
  learningProfileSchema,
  onboardingOptionsSchema,
  type VoiceAnswer,
  voiceAssessmentSchema,
} from './schemas';

export const onboardingKeys = {
  profile: ['me', 'learning-profile'] as const,
  options: ['onboarding', 'options'] as const,
  assessment: ['onboarding', 'voice-assessment'] as const,
};

export const learningProfileQueryOptions = () =>
  queryOptions({
    queryKey: onboardingKeys.profile,
    queryFn: ({ signal }) => apiRequest('/me/learning-profile', learningProfileSchema, { signal }),
  });

export const onboardingOptionsQueryOptions = () =>
  queryOptions({
    queryKey: onboardingKeys.options,
    queryFn: ({ signal }) => apiRequest('/onboarding/options', onboardingOptionsSchema, { signal }),
    staleTime: 60 * 60_000,
  });

export const voiceAssessmentQueryOptions = () =>
  queryOptions({
    queryKey: onboardingKeys.assessment,
    queryFn: ({ signal }) =>
      apiRequest('/onboarding/voice-assessment', voiceAssessmentSchema, { signal }),
    staleTime: Infinity,
  });

export function useUpdateLearningProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (update: LearningProfileUpdate) =>
      apiRequest('/me/learning-profile', learningProfileSchema, { method: 'PATCH', body: update }),
    onSuccess: (profile) => {
      queryClient.setQueryData(onboardingKeys.profile, profile);
    },
  });
}

/** Uploads one answer: a recording (multipart) or, when the learner types instead, text. */
export function useSubmitVoiceAnswer() {
  return useMutation({
    mutationFn: (answer: VoiceAnswer) => {
      let body: unknown;
      if ('audio' in answer) {
        const form = new FormData();
        form.set('promptId', answer.promptId);
        form.set('audio', answer.audio, 'answer.webm');
        body = form;
      } else {
        body = answer;
      }
      return apiRequest('/onboarding/voice-assessment/answers', z.undefined(), {
        method: 'POST',
        body,
        timeoutMs: 60_000,
      });
    },
  });
}

/** Scores the answers; the backend also stores the level in the learning profile. */
export function useFinishVoiceAssessment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiRequest('/onboarding/voice-assessment/complete', assessmentResultSchema, {
        method: 'POST',
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: onboardingKeys.profile }),
  });
}

/**
 * Tells the backend the learner's time zone, so streaks, "today" and reminders follow their day
 * rather than UTC. Best effort: setup must not fail because of it.
 */
async function sendTimeZone(): Promise<void> {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  try {
    await apiRequest('/me/settings', z.unknown(), { method: 'PATCH', body: { timeZone } });
  } catch {
    // The default (UTC) stays; the learner can still use the app.
  }
}

/**
 * Marks onboarding done (also used by "Skip setup"); the session then lets the learner in.
 * Every new account passes through here, so it is also where the time zone is recorded.
 */
export function useCompleteOnboarding() {
  const setSession = useSetSession();
  return useMutation({
    mutationFn: async () => {
      await sendTimeZone();
      return apiRequest('/me/onboarding/complete', sessionUserSchema, { method: 'POST' });
    },
    onSuccess: setSession,
  });
}
