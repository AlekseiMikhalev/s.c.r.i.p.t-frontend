import type { QueryClient } from '@tanstack/react-query';
import { type LoaderFunctionArgs, redirect } from 'react-router';
import { sessionQueryOptions } from '@/features/auth';

/**
 * Loader for routes that need a signed-in learner. This is a UX guard only: the backend
 * authorises every request itself (docs/adr/0005).
 */
export function requireSession(queryClient: QueryClient) {
  return async ({ request }: LoaderFunctionArgs) => {
    // `staleTime: 'static'`: navigation uses the cached session; screens revalidate it.
    const user = await queryClient.query({ ...sessionQueryOptions, staleTime: 'static' });
    if (!user) {
      const { pathname, search } = new URL(request.url);
      return redirect(
        `/signin?${new URLSearchParams({ next: `${pathname}${search}` }).toString()}`,
      );
    }
    return null;
  };
}
