import i18next from 'i18next';
import { z } from 'zod';
import { env } from '@/shared/config/env';
import { ApiContractError, ApiError, codeFromStatus } from './errors';

/**
 * The only place in the app that talks to the network (ESLint bans `fetch` elsewhere).
 * Every response is validated against a zod schema: the backend is an external trust boundary.
 * Conventions are those of the FastAPI backend, see docs/adr/0005.
 */

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type QueryValue = string | number | boolean | undefined;

export interface ApiRequestOptions {
  method?: HttpMethod;
  /** Serialised as JSON, except `FormData` (file uploads), which is sent as multipart. */
  body?: unknown;
  query?: Readonly<Record<string, QueryValue>>;
  /** Cancellation from the caller (TanStack Query passes one to every query function). */
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Lets the request outlive the page (e.g. saving state on `pagehide`); bodies up to 64 KB. */
  keepalive?: boolean;
}

const DEFAULT_TIMEOUT_MS = 15_000;
export const CSRF_COOKIE = 'csrf_token';
export const CSRF_HEADER = 'X-CSRF-Token';

const fastApiErrorSchema = z.object({
  detail: z.union([
    z.string(),
    z.object({ code: z.string().optional(), message: z.string() }),
    z.array(z.object({ loc: z.array(z.union([z.string(), z.number()])), msg: z.string() })),
  ]),
});

export function apiUrl(path: `/${string}`, query: ApiRequestOptions['query'] = {}): URL {
  const url = new URL(`${env.apiBaseUrl}${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url;
}

function readCookie(name: string): string | undefined {
  const prefix = `${name}=`;
  const entry = document.cookie.split('; ').find((part) => part.startsWith(prefix));
  return entry === undefined ? undefined : decodeURIComponent(entry.slice(prefix.length));
}

function parseJson(text: string): unknown {
  return text === '' ? undefined : (JSON.parse(text) as unknown);
}

function serialiseBody(body: unknown): BodyInit | undefined {
  if (body === undefined) return undefined;
  return body instanceof FormData ? body : JSON.stringify(body);
}

function toApiError(status: number, body: unknown): ApiError {
  const parsed = fastApiErrorSchema.safeParse(body);
  const code = codeFromStatus(status);
  if (!parsed.success) return new ApiError(status, code, `HTTP ${status}`);

  const { detail } = parsed.data;
  if (typeof detail === 'string') return new ApiError(status, code, detail);
  if (!Array.isArray(detail)) {
    return new ApiError(status, code, detail.message, { reason: detail.code });
  }

  // FastAPI request validation: loc is e.g. ["body", "profile", "goal"].
  const fieldErrors: Record<string, string> = {};
  for (const item of detail) {
    const field = item.loc.filter((_, index) => index > 0).join('.');
    fieldErrors[field || '_'] ??= item.msg;
  }
  return new ApiError(status, code, 'Validation failed', { fieldErrors });
}

export async function apiRequest<T>(
  path: `/${string}`,
  schema: z.ZodType<T>,
  options: ApiRequestOptions = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const headers = new Headers({ Accept: 'application/json' });
  // Learning content is localised by the backend (summaries, descriptions in the UI language).
  if (i18next.resolvedLanguage) headers.set('Accept-Language', i18next.resolvedLanguage);
  const multipart = options.body instanceof FormData;
  // For multipart the browser sets Content-Type itself, including the boundary.
  if (options.body !== undefined && !multipart) headers.set('Content-Type', 'application/json');
  if (method !== 'GET') {
    // Double-submit CSRF token; the session cookie itself is HttpOnly and never readable here.
    const csrfToken = readCookie(CSRF_COOKIE);
    if (csrfToken) headers.set(CSRF_HEADER, csrfToken);
  }

  const timeout = AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(apiUrl(path, options.query), {
      method,
      headers,
      body: serialiseBody(options.body),
      credentials: 'same-origin',
      keepalive: options.keepalive,
      signal,
    });
  } catch (error) {
    // Caller cancellations must stay AbortErrors so TanStack Query treats them as cancelled.
    if (options.signal?.aborted) throw error;
    if (timeout.aborted) throw new ApiError(0, 'timeout', 'Request timed out', { cause: error });
    throw new ApiError(0, 'network', 'Network request failed', { cause: error });
  }

  let body: unknown;
  try {
    body = parseJson(await response.text());
  } catch (error) {
    if (!response.ok) throw toApiError(response.status, undefined);
    throw new ApiContractError(path, 'body is not valid JSON', { cause: error });
  }

  if (!response.ok) throw toApiError(response.status, body);

  const result = schema.safeParse(body);
  if (!result.success) {
    // Report the shape mismatch only; the body may contain personal data.
    throw new ApiContractError(path, z.prettifyError(result.error));
  }
  return result.data;
}
