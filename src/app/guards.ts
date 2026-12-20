import type { QueryClient } from '@tanstack/react-query';
import { type LoaderFunctionArgs, redirect } from 'react-router';
import { sessionQueryOptions } from '@/features/auth';
import { paths } from '@/shared/lib/paths';
import { safeRedirect } from '@/shared/lib/safeRedirect';

/*
 * Route loaders that decide who may see a screen. They are UX guards only: the backend
 * authorises every request itself (docs/adr/0005).
 * `staleTime: 'static'`: navigation uses the cached session; screens revalidate it.
 */
const currentUser = (queryClient: QueryClient) =>
  queryClient.query({ ...sessionQueryOptions, staleTime: 'static' });

function signInRedirect(request: Request) {
  const { pathname, search } = new URL(request.url);
  return redirect(
    `${paths.signIn()}?${new URLSearchParams({ next: `${pathname}${search}` }).toString()}`,
  );
}

/** Screens that need a signed-in learner (onboarding included). */
export function requireSession(queryClient: QueryClient) {
  return async ({ request }: LoaderFunctionArgs) => {
    const user = await currentUser(queryClient);
    return user ? null : signInRedirect(request);
  };
}

/** The app proper: signed in, and the learning profile set up (or skipped). */
export function requireOnboarded(queryClient: QueryClient) {
  return async ({ request }: LoaderFunctionArgs) => {
    const user = await currentUser(queryClient);
    if (!user) return signInRedirect(request);
    return user.onboardingCompleted ? null : redirect(paths.onboarding('profile'));
  };
}

/**
 * Welcome and sign-in: a signed-in learner goes where they were heading, or Home. The emailed
 * password-reset link is the exception: it must open even in a browser that is still signed in.
 */
export function redirectIfSignedIn(queryClient: QueryClient) {
  return async ({ request }: LoaderFunctionArgs) => {
    const params = new URL(request.url).searchParams;
    if (params.get('mode') === 'reset' && params.has('token')) return null;
    const user = await currentUser(queryClient);
    if (!user) return null;
    if (!user.onboardingCompleted) return redirect(paths.onboarding('profile'));
    return redirect(safeRedirect(params.get('next'), paths.home()));
  };
}
