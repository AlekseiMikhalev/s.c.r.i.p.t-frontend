import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import i18next from 'i18next';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetDb } from '@/mocks/db';
import { server } from '@/mocks/node';
import { initI18n } from '@/shared/i18n/i18n';

// `findBy*` waits for routes, whose page components are lazy chunks; on a cold cache Vite compiles
// a chunk on first import, which can exceed the 1s default. This is an upper bound, not a delay.
configure({ asyncUtilTimeout: 3000 });

// Tests run against the same mock backend as the dev server; unmocked API calls fail loudly.
beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});

await initI18n('en');

afterEach(async () => {
  cleanup();
  server.resetHandlers();
  resetDb();
  localStorage.clear();
  if (i18next.language !== 'en') await i18next.changeLanguage('en');
});

afterAll(() => {
  server.close();
});
