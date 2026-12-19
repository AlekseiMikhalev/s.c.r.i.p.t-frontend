import type { QueryClient } from '@tanstack/react-query';
import type { RouteObject } from 'react-router';
import { learningProfileQueryOptions } from '@/features/onboarding';
import { paths } from '@/shared/lib/paths';
import { plansQueryOptions, settingsQueryOptions, subscriptionQueryOptions } from './api/queries';

/** Profile & settings and Subscription & usage. */
export function accountRoutes(queryClient: QueryClient): RouteObject[] {
  return [
    {
      path: paths.profile(),
      loader: () =>
        Promise.all([
          queryClient.query(settingsQueryOptions()),
          queryClient.query(learningProfileQueryOptions()),
        ]),
      lazy: { Component: async () => (await import('./ui/ProfilePage')).ProfilePage },
    },
    {
      path: paths.subscription(),
      loader: () =>
        Promise.all([
          queryClient.query(subscriptionQueryOptions()),
          queryClient.query(plansQueryOptions()),
        ]),
      lazy: { Component: async () => (await import('./ui/SubscriptionPage')).SubscriptionPage },
    },
  ];
}
