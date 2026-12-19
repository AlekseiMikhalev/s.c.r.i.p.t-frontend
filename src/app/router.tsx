import type { QueryClient } from '@tanstack/react-query';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router';
import { DEFAULT_SCREEN_PATH, MockupViewer, screenManifest } from '@/features/mockup-viewer';
import { requireSession } from './guards';
import { RouteError } from './RouteError';
import { RouteFallback } from './RouteFallback';

/** Screens reachable without signing in. Everything else sits behind `requireSession`. */
const PUBLIC_PATHS: ReadonlySet<string> = new Set(['/', '/signin']);

const toRoute = ({ path }: { path: string }): RouteObject => ({ path, element: <MockupViewer /> });

export function createRoutes(client: QueryClient): RouteObject[] {
  return [
    {
      errorElement: <RouteError />,
      hydrateFallbackElement: <RouteFallback />,
      children: [
        ...screenManifest.filter((screen) => PUBLIC_PATHS.has(screen.path)).map(toRoute),
        {
          loader: requireSession(client),
          children: screenManifest.filter((screen) => !PUBLIC_PATHS.has(screen.path)).map(toRoute),
        },
        { path: '*', element: <Navigate to={DEFAULT_SCREEN_PATH} replace /> },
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
