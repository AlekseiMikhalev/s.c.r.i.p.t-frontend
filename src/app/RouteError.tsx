import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { ApiError, upgradeReason } from '@/shared/api/errors';
import { paths } from '@/shared/lib/paths';
import styles from './RouteError.module.css';

/** Error boundary for the route tree: a calm, localised page instead of a blank screen. */
export function RouteError() {
  const error = useRouteError();
  const { t } = useTranslation();
  const notFound =
    (isRouteErrorResponse(error) && error.status === 404) ||
    (error instanceof ApiError && error.status === 404);
  // The plan blocks this screen (402): explain why and offer the plans.
  const upgrade = upgradeReason(error);
  const expected = notFound || upgrade !== null;

  useEffect(() => {
    // Until error reporting exists (it must scrub personal data), surface it in the console.
    if (!expected) console.error(error);
  }, [error, expected]);

  const copy = upgrade
    ? (`upgrade.${upgrade}` as const)
    : notFound
      ? ('notFound' as const)
      : ('generic' as const);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t(`errors.${copy}.title`)}</h1>
      <p className={styles.body}>{t(`errors.${copy}.body`)}</p>
      <div className={styles.actions}>
        {upgrade && (
          <Link className={styles.action} to={paths.subscription()}>
            {t('errors.upgrade.seePlans')}
          </Link>
        )}
        {!expected && (
          <button
            type="button"
            className={styles.action}
            onClick={() => {
              window.location.reload();
            }}
          >
            {t('errors.reload')}
          </button>
        )}
        <Link className={styles.action} to={paths.home()}>
          {t('errors.goHome')}
        </Link>
      </div>
    </main>
  );
}
