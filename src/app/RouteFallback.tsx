import { useTranslation } from 'react-i18next';
import styles from './RouteFallback.module.css';

/** Shown while the first route's loaders run. */
export function RouteFallback() {
  const { t } = useTranslation();
  return (
    <div className={styles.fallback} role="status">
      {t('status.loading')}
    </div>
  );
}
