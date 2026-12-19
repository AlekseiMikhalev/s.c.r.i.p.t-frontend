/**
 * Returns `target` only if it is a same-origin, root-relative path; otherwise `fallback`.
 * Guards `?next=` against open redirects (`//evil.com`, `https://…`, `/\evil.com`, `javascript:`).
 */
export function safeRedirect(target: string | null | undefined, fallback: string): string {
  if (!target?.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
    return fallback;
  }
  try {
    const url = new URL(target, window.location.origin);
    if (url.origin !== window.location.origin) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** Allows a same-origin path, or an https URL on one of `origins` (e.g. an OAuth provider). */
export function isAllowedExternalUrl(target: string, origins: readonly string[]): boolean {
  if (safeRedirect(target, '') !== '') return true;
  try {
    const url = new URL(target);
    return url.protocol === 'https:' && origins.includes(url.origin);
  } catch {
    return false;
  }
}
