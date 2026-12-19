import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { queryClient } from '@/app/queryClientInstance';
import { createAppRouter } from '@/app/router';
import { initI18n } from '@/shared/i18n/i18n';
import { detectLocale } from '@/shared/i18n/locales';
import '@fontsource-variable/dm-sans';
import '@/styles/global.css';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing from index.html');

async function startMockApiIfEnabled(): Promise<void> {
  // `__API_MOCKING__` is a build-time constant: production builds drop this branch and the
  // whole mock backend with it (checked by scripts/check-no-mocks.js).
  if (!__API_MOCKING__) return;
  const { startMockApi } = await import('@/mocks/browser');
  await startMockApi();
}

// Start routing only once requests can be answered (the router runs the first loaders as soon as
// it is created) and render once the UI language is loaded (no flash of untranslated keys).
await Promise.all([startMockApiIfEnabled(), initI18n(detectLocale())]);
const router = createAppRouter(queryClient);

createRoot(container).render(
  <StrictMode>
    <App router={router} />
  </StrictMode>,
);
