import type { QueryClient } from '@tanstack/react-query';
import type { LoaderFunctionArgs, RouteObject } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { homeQueryOptions, showQueryOptions, showsQueryOptions } from './api/queries';
import { parseFilters } from './model/filters';

/**
 * Catalogue routes. Loaders prime the query cache so pages render with data and without request
 * waterfalls; the page components are separate chunks.
 */
export function catalogRoutes(queryClient: QueryClient): RouteObject[] {
  return [
    {
      path: paths.home(),
      loader: () => queryClient.query(homeQueryOptions()),
      lazy: { Component: async () => (await import('./ui/HomePage')).HomePage },
    },
    {
      path: paths.explore(),
      loader: ({ request }: LoaderFunctionArgs) =>
        queryClient.query(showsQueryOptions(parseFilters(new URL(request.url).searchParams))),
      lazy: { Component: async () => (await import('./ui/ExplorePage')).ExplorePage },
    },
    {
      path: '/shows/:showId',
      loader: ({ params }: LoaderFunctionArgs) =>
        queryClient.query(showQueryOptions(params.showId ?? '')),
      lazy: { Component: async () => (await import('./ui/ShowPage')).ShowPage },
    },
  ];
}
