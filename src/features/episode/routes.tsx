import type { QueryClient } from '@tanstack/react-query';
import type { LoaderFunctionArgs, RouteObject } from 'react-router';
import {
  castQueryOptions,
  decisionQueryOptions,
  episodeQueryOptions,
  practiceQueryOptions,
  recapQueryOptions,
  scriptQueryOptions,
} from './api/queries';

const base = '/shows/:showId/episodes/:episodeId';
const ids = ({ params }: LoaderFunctionArgs) =>
  [params.showId ?? '', params.episodeId ?? ''] as const;

/**
 * Episode screens. Character and briefing sit inside the app shell; watch, practice, decide and
 * recap are immersive and full-bleed, so the app mounts the two groups under different layouts.
 */
export function episodeRoutes(queryClient: QueryClient): {
  inShell: RouteObject[];
  immersive: RouteObject[];
} {
  const episode = (args: LoaderFunctionArgs) =>
    queryClient.query(episodeQueryOptions(...ids(args)));

  return {
    inShell: [
      {
        path: `${base}/character`,
        loader: (args) =>
          Promise.all([episode(args), queryClient.query(castQueryOptions(ids(args)[0]))]),
        lazy: { Component: async () => (await import('./ui/CharacterPage')).CharacterPage },
      },
      {
        path: `${base}/briefing`,
        loader: episode,
        lazy: { Component: async () => (await import('./ui/BriefingPage')).BriefingPage },
      },
    ],
    immersive: [
      {
        path: `${base}/watch`,
        loader: (args) =>
          Promise.all([episode(args), queryClient.query(scriptQueryOptions(...ids(args)))]),
        lazy: { Component: async () => (await import('./ui/PlayerPage')).PlayerPage },
      },
      {
        path: `${base}/practice`,
        loader: (args) =>
          Promise.all([episode(args), queryClient.query(practiceQueryOptions(...ids(args)))]),
        lazy: { Component: async () => (await import('./ui/PracticePage')).PracticePage },
      },
      {
        path: `${base}/decide`,
        loader: (args) =>
          Promise.all([episode(args), queryClient.query(decisionQueryOptions(...ids(args)))]),
        lazy: { Component: async () => (await import('./ui/DecisionPage')).DecisionPage },
      },
      {
        path: `${base}/recap`,
        loader: (args) =>
          Promise.all([episode(args), queryClient.query(recapQueryOptions(...ids(args)))]),
        lazy: { Component: async () => (await import('./ui/RecapPage')).RecapPage },
      },
    ],
  };
}
