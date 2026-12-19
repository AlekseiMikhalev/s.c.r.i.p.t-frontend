import type { QueryClient } from '@tanstack/react-query';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { accountRoutes } from '@/features/account';
import { activityRoutes } from '@/features/activity';
import { authRoutes } from '@/features/auth';
import { catalogRoutes } from '@/features/catalog';
import { episodeRoutes } from '@/features/episode';
import { learningRoutes } from '@/features/learning';
import { MOCKUPS_BASE, MockupViewer } from '@/features/mockup-viewer';
import { onboardingRoutes } from '@/features/onboarding';
import { paths } from '@/shared/lib/paths';
import { redirectIfSignedIn, requireOnboarded, requireSession } from './guards';
import { AccountLayout } from './layouts/AccountLayout';
import { AppShell } from './layouts/AppShell';
import { RouteError } from './RouteError';
import { RouteFallback } from './RouteFallback';

/** The design reference: every approved mockup, in dev and mock builds only. */
const mockupRoutes: RouteObject[] =
  import.meta.env.DEV || __API_MOCKING__
    ? [{ path: `${MOCKUPS_BASE}/*`, element: <MockupViewer /> }]
    : [];

export function createRoutes(client: QueryClient): RouteObject[] {
  const episode = episodeRoutes(client);
  return [
    {
      errorElement: <RouteError />,
      hydrateFallbackElement: <RouteFallback />,
      children: [
        ...mockupRoutes,
        { loader: redirectIfSignedIn(client), children: authRoutes(client) },
        { loader: requireSession(client), children: onboardingRoutes(client) },
        {
          loader: requireOnboarded(client),
          children: [
            {
              element: <AppShell />,
              children: [
                ...catalogRoutes(client),
                ...episode.inShell,
                ...learningRoutes(client),
                {
                  element: <AccountLayout />,
                  children: [...accountRoutes(client), ...activityRoutes(client)],
                },
              ],
            },
            ...episode.immersive,
          ],
        },
        { path: '*', element: <Navigate to={paths.home()} replace /> },
      ],
    },
  ];
}

/**
 * Creating a data router immediately runs the loaders of the current URL, so call this only once
 * the app is ready to serve requests (after the mock API has started, see main.tsx).
 */
export function createAppRouter(client: QueryClient) {
  return createBrowserRouter(createRoutes(client));
}
