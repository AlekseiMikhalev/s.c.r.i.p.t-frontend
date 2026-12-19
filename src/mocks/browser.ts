import { setupWorker } from 'msw/browser';
import { env } from '@/shared/config/env';
import { handlers } from './handlers';

/** Starts the mock backend in the browser. Loaded by `main.tsx` only when `__API_MOCKING__`. */
export async function startMockApi(): Promise<void> {
  const apiRoot = new URL(env.apiBaseUrl, window.location.origin).href;
  await setupWorker(...handlers).start({
    // Assets and other origins pass through; an API call without a handler is a bug.
    onUnhandledFrame({ frame, defaults }) {
      if (requestUrl(frame.data)?.startsWith(apiRoot)) defaults.error();
    },
  });
}

function requestUrl(frameData: unknown): string | undefined {
  if (typeof frameData !== 'object' || frameData === null || !('request' in frameData)) return;
  return frameData.request instanceof Request ? frameData.request.url : undefined;
}
