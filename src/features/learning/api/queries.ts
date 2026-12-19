import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/shared/api/http';
import { progressSchema, type Rating, vocabularySchema } from './schemas';

export const learningKeys = {
  /** The learner's words and review schedule. Other features invalidate it when they save words. */
  vocabulary: ['me', 'vocabulary'] as const,
  progress: ['me', 'progress'] as const,
};

export const vocabularyQueryOptions = () =>
  queryOptions({
    queryKey: learningKeys.vocabulary,
    queryFn: ({ signal }) => apiRequest('/me/vocabulary', vocabularySchema, { signal }),
  });

export const progressQueryOptions = () =>
  queryOptions({
    queryKey: learningKeys.progress,
    queryFn: ({ signal }) => apiRequest('/me/progress', progressSchema, { signal }),
  });

/** Records how well the learner remembered a word; the server answers with the new schedule. */
export function useReviewWord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ wordId, rating }: { wordId: string; rating: Rating }) =>
      apiRequest(`/me/vocabulary/${encodeURIComponent(wordId)}/reviews`, vocabularySchema, {
        method: 'POST',
        body: { rating },
      }),
    onSuccess: (vocabulary) => {
      queryClient.setQueryData(vocabularyQueryOptions().queryKey, vocabulary);
      return queryClient.invalidateQueries({ queryKey: learningKeys.progress });
    },
  });
}

/** Saves or unsaves a word, optimistically. */
export function useToggleSavedWord() {
  const queryClient = useQueryClient();
  const { queryKey } = vocabularyQueryOptions();
  return useMutation({
    mutationFn: ({ wordId, saved }: { wordId: string; saved: boolean }) =>
      saved
        ? apiRequest('/me/vocabulary', z.undefined(), { method: 'POST', body: { termId: wordId } })
        : apiRequest(`/me/vocabulary/${encodeURIComponent(wordId)}`, z.undefined(), {
            method: 'DELETE',
          }),
    onMutate: async ({ wordId, saved }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (vocabulary) =>
        vocabulary
          ? {
              ...vocabulary,
              words: vocabulary.words.map((word) =>
                word.id === wordId ? { ...word, saved } : word,
              ),
            }
          : vocabulary,
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
