/**
 * Full-page navigation, for leaving the SPA (e.g. to an OAuth provider). Wrapped so tests can
 * observe it: jsdom does not implement navigation.
 */
export function leaveApp(url: string): void {
  window.location.assign(url);
}
