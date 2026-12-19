import { RouterProvider } from 'react-router';
import { AppProviders } from './AppProviders';
import { queryClient } from './queryClientInstance';
import type { createAppRouter } from './router';

interface AppProps {
  router: ReturnType<typeof createAppRouter>;
}

export function App({ router }: AppProps) {
  return (
    <AppProviders client={queryClient}>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
