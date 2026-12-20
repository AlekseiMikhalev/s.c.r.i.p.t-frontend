import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { ApiContractError, ApiError } from '@/shared/api/errors';
import { apiRequest } from '@/shared/api/http';
import { isAllowedExternalUrl } from '@/shared/lib/safeRedirect';
import {
  landingSchema,
  type NewPasswordForm,
  type OAuthProvider,
  oauthStartSchema,
  type ResetForm,
  type SessionUser,
  type SignInForm,
  type SignUpForm,
  sessionUserSchema,
} from './schemas';

const sessionKey = ['session'] as const;
const publicKey = 'public';

/** Learner-specific cache entries: everything except the session and public (signed-out) data. */
const isLearnerData = (queryKey: readonly unknown[]) =>
  queryKey[0] !== sessionKey[0] && queryKey[0] !== publicKey;

/** Resolves to `null` for guests, so "signed out" is cacheable state rather than an error. */
async function fetchSession(signal: AbortSignal): Promise<SessionUser | null> {
  try {
    return await apiRequest('/auth/session', sessionUserSchema, { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const sessionQueryOptions = queryOptions({
  queryKey: sessionKey,
  queryFn: ({ signal }) => fetchSession(signal),
  staleTime: 5 * 60_000,
});

export const landingQueryOptions = () =>
  queryOptions({
    queryKey: [publicKey, 'landing'],
    queryFn: ({ signal }) => apiRequest('/public/landing', landingSchema, { signal }),
    staleTime: Infinity,
  });

/** Stores the new session; every cached learner-specific response belongs to someone else now. */
function useStartSession() {
  const queryClient = useQueryClient();
  return (user: SessionUser) => {
    queryClient.removeQueries({ predicate: (query) => isLearnerData(query.queryKey) });
    queryClient.setQueryData(sessionKey, user);
  };
}

export function useSignIn() {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: (form: SignInForm) =>
      apiRequest('/auth/sign-in', sessionUserSchema, { method: 'POST', body: form }),
    onSuccess: startSession,
  });
}

export function useSignUp() {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: (form: SignUpForm) =>
      apiRequest('/auth/sign-up', sessionUserSchema, { method: 'POST', body: form }),
    onSuccess: startSession,
  });
}

/** Always succeeds from the user's point of view: the API never reveals whether an email exists. */
export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (form: ResetForm) =>
      apiRequest('/auth/password-reset', z.undefined(), { method: 'POST', body: form }),
  });
}

/**
 * Sets a new password from the emailed link. The backend ends every session of the account, so
 * the learner is signed out here too and logs in again with the new password.
 */
export function useConfirmPasswordReset() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ token, password }: NewPasswordForm & { token: string }) =>
      apiRequest('/auth/password-reset/confirm', z.undefined(), {
        method: 'POST',
        body: { token, password },
      }),
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (query) => isLearnerData(query.queryKey) });
      queryClient.setQueryData(sessionKey, null);
    },
  });
}

/**
 * Where the backend may send the browser to sign in (or a same-origin path). Anything else is
 * refused, so a compromised or misconfigured response can't turn sign-in into an open redirect.
 */
const OAUTH_ORIGINS = ['https://accounts.google.com', 'https://appleid.apple.com'];

/** Asks the backend where to send the learner for the provider's consent screen. */
export function useStartOAuth() {
  return useMutation({
    mutationFn: async ({ provider, next }: { provider: OAuthProvider; next: string }) => {
      const path = `/auth/oauth/${provider}/start` as const;
      const result = await apiRequest(path, oauthStartSchema, { method: 'POST', body: { next } });
      if (!isAllowedExternalUrl(result.authorizationUrl, OAUTH_ORIGINS)) {
        throw new ApiContractError(path, 'authorizationUrl is not an allowed sign-in origin');
      }
      return result;
    },
  });
}

/** Ends the session and drops every cached learner-specific response. */
export function useSignOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiRequest('/auth/sign-out', z.undefined(), { method: 'POST' }),
    onSuccess: () => {
      queryClient.removeQueries({ predicate: (query) => isLearnerData(query.queryKey) });
      queryClient.setQueryData(sessionKey, null);
    },
  });
}

/** Replaces the cached session, e.g. after onboarding marks it completed. */
export function useSetSession() {
  const queryClient = useQueryClient();
  return (user: SessionUser) => queryClient.setQueryData(sessionKey, user);
}
