import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

interface AppProvidersProps {
  client: QueryClient;
  children: ReactNode;
}

/** App-wide providers, shared by the real app and component tests. */
export function AppProviders({ client, children }: AppProvidersProps) {
  const { i18n } = useTranslation();

  // Learning content comes back in the UI language, so refetch it when the language changes.
  useEffect(() => {
    const refetch = () => void client.invalidateQueries();
    i18n.on('languageChanged', refetch);
    return () => {
      i18n.off('languageChanged', refetch);
    };
  }, [client, i18n]);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
