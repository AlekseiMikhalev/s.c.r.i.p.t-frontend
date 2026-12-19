import { env } from '@/shared/config/env';

/** Handler URL for an API path, mirroring how `shared/api/http.ts` builds request URLs. */
export function api(path: `/${string}`): string {
  return `${env.apiBaseUrl}${path}`;
}
