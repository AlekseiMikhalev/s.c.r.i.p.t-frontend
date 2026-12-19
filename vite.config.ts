import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { msw } from 'msw/vite';
import { defineConfig } from 'vite';

/**
 * API mocking (docs/adr/0004): the dev server and `--mode mock` builds answer `/api` from the MSW
 * mock backend in `src/mocks`. Production builds never contain it (`scripts/check-no-mocks.js`).
 * Set `VITE_API_MOCKING=off` to run the dev server against a real FastAPI backend instead.
 */
function isApiMockingEnabled(mode: string): boolean {
  if (process.env.VITE_API_MOCKING === 'off') return false;
  return mode === 'development' || mode === 'mock';
}

export default defineConfig(({ mode }) => {
  const apiMocking = isApiMockingEnabled(mode);

  return {
    // `worker-only` serves/emits mockServiceWorker.js; the app starts the worker itself.
    plugins: [react(), ...(apiMocking ? [msw({ mode: 'worker-only' })] : [])],
    define: { __API_MOCKING__: JSON.stringify(apiMocking) },
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      host: '127.0.0.1',
      // Same-origin API in every environment (docs/adr/0005): in development the FastAPI
      // backend sits behind this proxy, so session cookies work without CORS.
      proxy: apiMocking
        ? undefined
        : { '/api': { target: process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:8000' } },
      // Polling keeps HMR reliable on file systems without native watch events.
      // Opt out with VITE_NO_POLLING=1 if your machine supports inotify/FSEvents.
      watch: process.env.VITE_NO_POLLING
        ? undefined
        : {
            usePolling: true,
            interval: 1000,
            ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/dist-mock/**'],
          },
    },
    preview: { host: '127.0.0.1' },
    build: { sourcemap: true },
  };
});
