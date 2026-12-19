import type { QueryClient } from '@tanstack/react-query';
import type { RouteObject } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { progressQueryOptions, vocabularyQueryOptions } from './api/queries';

/** Vocabulary review and learning progress, inside the app shell. */
export function learningRoutes(queryClient: QueryClient): RouteObject[] {
  return [
    {
      path: paths.vocabulary(),
      loader: () => queryClient.query(vocabularyQueryOptions()),
      lazy: { Component: async () => (await import('./ui/VocabularyPage')).VocabularyPage },
    },
    {
      path: paths.progress(),
      loader: () => queryClient.query(progressQueryOptions()),
      lazy: { Component: async () => (await import('./ui/ProgressPage')).ProgressPage },
    },
  ];
}
