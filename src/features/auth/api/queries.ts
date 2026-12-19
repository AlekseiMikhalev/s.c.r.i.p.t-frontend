import { queryOptions } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/errors';
import { apiRequest } from '@/shared/api/http';
import { type SessionUser, sessionUserSchema } from './schemas';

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
  queryKey: ['session'],
  queryFn: ({ signal }) => fetchSession(signal),
  staleTime: 5 * 60_000,
});
