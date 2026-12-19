import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import i18next from 'i18next';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetDb } from '@/mocks/db';
import { server } from '@/mocks/node';
import { initI18n } from '@/shared/i18n/i18n';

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
