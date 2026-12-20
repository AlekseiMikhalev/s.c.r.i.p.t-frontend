import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { catalogKeys } from '@/features/catalog';
import { learningKeys } from '@/features/learning';
import { apiRequest } from '@/shared/api/http';
import {
  castSchema,
  completedStepsSchema,
  decisionSchema,
  type EpisodeDetail,
  episodeDetailSchema,
  feedbackSchema,
  type JourneyStep,
  practiceSchema,
  recapSchema,
  scriptSchema,
} from './schemas';

const id = encodeURIComponent;
const showPath = (showId: string) => `/shows/${id(showId)}` as const;
const episodePath = (showId: string, episodeId: string) =>
  `/shows/${id(showId)}/episodes/${id(episodeId)}` as const;

export const episodeKeys = {
  /** Everything cached for one show's episodes. */
  show: (showId: string) => ['shows', showId] as const,
  cast: (showId: string) => ['shows', showId, 'cast'] as const,
  episode: (showId: string, episodeId: string) => ['shows', showId, 'episodes', episodeId] as const,
  part: (showId: string, episodeId: string, part: string) =>
    ['shows', showId, 'episodes', episodeId, part] as const,
};

export const castQueryOptions = (showId: string) =>
  queryOptions({
    queryKey: episodeKeys.cast(showId),
    queryFn: ({ signal }) => apiRequest(`${showPath(showId)}/characters`, castSchema, { signal }),
  });

export const episodeQueryOptions = (showId: string, episodeId: string) =>
  queryOptions({
    queryKey: episodeKeys.episode(showId, episodeId),
    queryFn: ({ signal }) =>
      apiRequest(episodePath(showId, episodeId), episodeDetailSchema, { signal }),
  });

export const scriptQueryOptions = (showId: string, episodeId: string) =>
  queryOptions({
    queryKey: episodeKeys.part(showId, episodeId, 'script'),
    queryFn: ({ signal }) =>
      apiRequest(`${episodePath(showId, episodeId)}/script`, scriptSchema, { signal }),
  });

export const practiceQueryOptions = (showId: string, episodeId: string) =>
  queryOptions({
    queryKey: episodeKeys.part(showId, episodeId, 'practice'),
    queryFn: ({ signal }) =>
      apiRequest(`${episodePath(showId, episodeId)}/practice`, practiceSchema, { signal }),
  });

export const decisionQueryOptions = (showId: string, episodeId: string) =>
  queryOptions({
    queryKey: episodeKeys.part(showId, episodeId, 'decision'),
    queryFn: ({ signal }) =>
      apiRequest(`${episodePath(showId, episodeId)}/decision`, decisionSchema, { signal }),
  });

export const recapQueryOptions = (showId: string, episodeId: string) =>
  queryOptions({
    queryKey: episodeKeys.part(showId, episodeId, 'recap'),
    queryFn: ({ signal }) =>
      apiRequest(`${episodePath(showId, episodeId)}/recap`, recapSchema, { signal }),
  });

export function useChooseCharacter(showId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (characterId: string) =>
      apiRequest(`${showPath(showId)}/character`, z.object({ selectedCharacterId: z.string() }), {
        method: 'PUT',
        body: { characterId },
      }),
    // The character changes episode text ("A decision for Alba"), so drop cached episodes.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: episodeKeys.show(showId) }),
  });
}

/** Server checkpoint: a stage of the episode is done. Updates the stepper everywhere. */
export function useCompleteStep(showId: string, episodeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (step: JourneyStep) =>
      apiRequest(`${episodePath(showId, episodeId)}/steps/${step}/complete`, completedStepsSchema, {
        method: 'POST',
      }),
    onSuccess: ({ completedSteps }) => {
      queryClient.setQueryData(
        episodeQueryOptions(showId, episodeId).queryKey,
        (episode: EpisodeDetail | undefined) => episode && { ...episode, completedSteps },
      );
    },
  });
}

/** Remembers the playback position so the learner can resume (fire and forget). */
export function useSavePosition(showId: string, episodeId: string) {
  return useMutation({
    mutationFn: (positionSeconds: number) =>
      apiRequest(`${episodePath(showId, episodeId)}/position`, z.undefined(), {
        method: 'PUT',
        body: { positionSeconds: Math.floor(positionSeconds) },
        // Often sent as the learner leaves (route change, tab closed); keepalive lets it finish.
        keepalive: true,
      }),
  });
}

/** Saves or removes a word from the learner's vocabulary, optimistically. */
export function useToggleSavedTerm(showId: string, episodeId: string) {
  const queryClient = useQueryClient();
  const key = scriptQueryOptions(showId, episodeId).queryKey;
  return useMutation({
    mutationFn: ({ termId, saved }: { termId: string; saved: boolean }) =>
      saved
        ? apiRequest('/me/vocabulary', z.undefined(), { method: 'POST', body: { termId } })
        : apiRequest(`/me/vocabulary/${id(termId)}`, z.undefined(), { method: 'DELETE' }),
    onMutate: async ({ termId, saved }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (script) => {
        if (!script) return script;
        const others = script.savedTermIds.filter((saved) => saved !== termId);
        return { ...script, savedTermIds: saved ? [...others, termId] : others };
      });
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: learningKeys.vocabulary }),
  });
}

export type PracticeAnswer = { turnId: string } & ({ text: string } | { audio: Blob });

export function useAnswerTurn(showId: string, episodeId: string) {
  return useMutation({
    mutationFn: (answer: PracticeAnswer) => {
      let body: unknown = { text: 'text' in answer ? answer.text : '' };
      if ('audio' in answer) {
        const form = new FormData();
        form.set('audio', answer.audio, 'answer.webm');
        body = form;
      }
      return apiRequest(
        `${episodePath(showId, episodeId)}/practice/${id(answer.turnId)}/answers`,
        feedbackSchema,
        { method: 'POST', body, timeoutMs: 60_000 },
      );
    },
  });
}

export function useChooseOption(showId: string, episodeId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (optionId: string) =>
      apiRequest(`${episodePath(showId, episodeId)}/decision`, completedStepsSchema, {
        method: 'POST',
        body: { optionId },
      }),
    onSuccess: async ({ completedSteps }) => {
      queryClient.setQueryData(
        episodeQueryOptions(showId, episodeId).queryKey,
        (episode: EpisodeDetail | undefined) => episode && { ...episode, completedSteps },
      );
      // The recap and the catalogue (progress, continue watching) depend on the choice.
      await queryClient.invalidateQueries({
        queryKey: recapQueryOptions(showId, episodeId).queryKey,
      });
      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
      await queryClient.invalidateQueries({ queryKey: learningKeys.progress });
    },
  });
}
