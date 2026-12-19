import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { ApiError } from '@/shared/api/errors';
import styles from './RouteError.module.css';

/** Error boundary for the route tree: a calm, localised page instead of a blank screen. */
export function RouteError() {
  const error = useRouteError();
  const { t } = useTranslation();
  const notFound =
    (isRouteErrorResponse(error) && error.status === 404) ||
    (error instanceof ApiError && error.status === 404);

  useEffect(() => {
    // Until error reporting exists (it must scrub personal data), surface it in the console.
    if (!notFound) console.error(error);
  }, [error, notFound]);

  const copy = notFound ? 'notFound' : 'generic';

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t(`errors.${copy}.title`)}</h1>
      <p className={styles.body}>{t(`errors.${copy}.body`)}</p>
      <div className={styles.actions}>
        {!notFound && (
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
        <Link className={styles.action} to="/home">
          {t('errors.goHome')}
        </Link>
      </div>
    </main>
  );
}
