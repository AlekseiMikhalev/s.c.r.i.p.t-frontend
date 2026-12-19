import type { QueryClient } from '@tanstack/react-query';
import { Navigate, type RouteObject } from 'react-router';
import { paths } from '@/shared/lib/paths';
import {
  learningProfileQueryOptions,
  onboardingOptionsQueryOptions,
  voiceAssessmentQueryOptions,
} from './api/queries';

/** The setup flow after sign-up: `/onboarding/{profile,voice,preferences}`. */
export function onboardingRoutes(queryClient: QueryClient): RouteObject[] {
  return [
    {
      path: '/onboarding',
      loader: () =>
        Promise.all([
          queryClient.query(onboardingOptionsQueryOptions()),
          queryClient.query(learningProfileQueryOptions()),
        ]),
      lazy: {
        Component: async () => (await import('./ui/OnboardingLayout')).OnboardingLayout,
      },
      children: [
        { index: true, element: <Navigate to={paths.onboarding('profile')} replace /> },
        {
          path: 'profile',
          lazy: { Component: async () => (await import('./ui/ProfileStep')).ProfileStep },
        },
        {
          path: 'voice',
          loader: () => queryClient.query(voiceAssessmentQueryOptions()),
          lazy: { Component: async () => (await import('./ui/VoiceStep')).VoiceStep },
        },
        {
          path: 'preferences',
          lazy: {
            Component: async () => (await import('./ui/PreferencesStep')).PreferencesStep,
          },
        },
      ],
    },
  ];
}
