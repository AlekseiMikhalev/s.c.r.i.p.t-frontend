import type { QueryClient } from '@tanstack/react-query';
import type { RouteObject } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { landingQueryOptions } from './api/queries';

/** Signed-out screens. The app wraps them in a guard that sends signed-in learners onwards. */
export function authRoutes(queryClient: QueryClient): RouteObject[] {
  const loader = () => queryClient.query(landingQueryOptions());
  return [
    {
      path: paths.welcome(),
      loader,
      lazy: { Component: async () => (await import('./ui/WelcomePage')).WelcomePage },
    },
    {
      path: paths.signIn(),
      loader,
      lazy: { Component: async () => (await import('./ui/SignInPage')).SignInPage },
    },
  ];
}
