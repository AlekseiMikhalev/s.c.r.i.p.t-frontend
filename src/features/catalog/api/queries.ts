import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '@/shared/api/http';
import type { ShowFilters } from '../model/filters';
import { homeFeedSchema, type ShowDetail, showDetailSchema, showListSchema } from './schemas';

export const catalogKeys = {
  all: ['catalog'] as const,
  home: () => [...catalogKeys.all, 'home'] as const,
  shows: (filters: ShowFilters) => [...catalogKeys.all, 'shows', filters] as const,
  show: (showId: string) => [...catalogKeys.all, 'show', showId] as const,
};

export const homeQueryOptions = () =>
  queryOptions({
    queryKey: catalogKeys.home(),
    queryFn: ({ signal }) => apiRequest('/me/home', homeFeedSchema, { signal }),
  });

export const showsQueryOptions = (filters: ShowFilters) =>
  queryOptions({
    queryKey: catalogKeys.shows(filters),
    queryFn: ({ signal }) => apiRequest('/shows', showListSchema, { signal, query: filters }),
  });

export const showQueryOptions = (showId: string) =>
  queryOptions({
    queryKey: catalogKeys.show(showId),
    queryFn: ({ signal }) =>
      apiRequest(`/shows/${encodeURIComponent(showId)}`, showDetailSchema, { signal }),
  });

/** Adds or removes a show from My Learning, updating the page immediately. */
export function useToggleMyLearning(showId: string) {
  const queryClient = useQueryClient();
  const queryKey = catalogKeys.show(showId);

  return useMutation({
    mutationFn: (add: boolean) =>
      apiRequest(`/me/learning-list/${encodeURIComponent(showId)}`, z.undefined(), {
        method: add ? 'PUT' : 'DELETE',
      }),
    onMutate: async (add) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<ShowDetail>(queryKey);
      if (previous) queryClient.setQueryData(queryKey, { ...previous, inMyLearning: add });
      return { previous };
    },
    onError: (_error, _add, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });
}
