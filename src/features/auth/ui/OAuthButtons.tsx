import { useTranslation } from 'react-i18next';
import { leaveApp } from '@/shared/lib/browser';
import { Button } from '@/shared/ui/Button';
import { useStartOAuth } from '../api/queries';
import type { OAuthProvider } from '../api/schemas';
import styles from './AuthForms.module.css';
import { ProviderIcon } from './ProviderIcon';

const PROVIDERS: readonly { id: OAuthProvider; name: string }[] = [
  { id: 'google', name: 'Google' },
  { id: 'apple', name: 'Apple' },
];

interface OAuthButtonsProps {
  /** Same-origin path to return to after the provider's consent screen. */
  next: string;
}

export function OAuthButtons({ next }: OAuthButtonsProps) {
  const { t } = useTranslation('auth');
  const start = useStartOAuth();
  const failedProvider = PROVIDERS.find((provider) => provider.id === start.variables?.provider);

  return (
    <div className={styles.oauth}>
      <p className={styles.divider}>
        <span>{t('oauth.or')}</span>
      </p>
      {PROVIDERS.map((provider) => (
        <Button
          key={provider.id}
          className={styles.wide}
          icon={<ProviderIcon provider={provider.id} />}
          disabled={start.isPending}
          onClick={() => {
            start.mutate(
              { provider: provider.id, next },
              {
                onSuccess: ({ authorizationUrl }) => {
                  leaveApp(authorizationUrl);
                },
              },
            );
          }}
        >
          {t(provider.id === 'google' ? 'oauth.google' : 'oauth.apple')}
        </Button>
      ))}
      {start.isError && failedProvider && (
        <p className={styles.alert} role="alert">
          {t('errors.oauth', { provider: failedProvider.name })}
        </p>
      )}
    </div>
  );
}
