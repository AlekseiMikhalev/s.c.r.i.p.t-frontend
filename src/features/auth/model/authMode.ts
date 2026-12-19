import { paths } from '@/shared/lib/paths';

export type AuthMode = 'signin' | 'signup' | 'reset';

export function parseAuthMode(value: string | null): AuthMode {
  return value === 'signup' || value === 'reset' ? value : 'signin';
}

/** Link to the sign-in page in `mode`, carrying `next` along so the learner ends up where they were going. */
export function authHref(mode: AuthMode, next: string | null): string {
  const params = new URLSearchParams();
  if (mode !== 'signin') params.set('mode', mode);
  if (next) params.set('next', next);
  const query = params.toString();
  return query ? `${paths.signIn()}?${query}` : paths.signIn();
}
