import type { QueryClient } from '@tanstack/react-query';
import type { RouteObject } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { activityQueryOptions, notificationsQueryOptions } from './api/queries';

/** Notifications & activity. */
export function activityRoutes(queryClient: QueryClient): RouteObject[] {
  return [
    {
      path: paths.activity(),
      loader: () =>
        Promise.all([
          queryClient.query(notificationsQueryOptions()),
          queryClient.query(activityQueryOptions()),
        ]),
      lazy: { Component: async () => (await import('./ui/ActivityPage')).ActivityPage },
    },
  ];
}
