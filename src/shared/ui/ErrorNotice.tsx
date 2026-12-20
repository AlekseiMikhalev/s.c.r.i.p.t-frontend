import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { upgradeReason } from '@/shared/api/errors';
import { paths } from '@/shared/lib/paths';
import styles from './ErrorNotice.module.css';

interface ErrorNoticeProps {
  error: unknown;
  /** What to say for any other failure, already translated. */
  fallback: string;
  className?: string;
}

/**
 * Inline message for a failed action. When the plan blocks it (402), the learner is told why and
 * offered the plans instead of a generic "try again".
 */
export function ErrorNotice({ error, fallback, className }: ErrorNoticeProps) {
  const { t } = useTranslation();
  const reason = upgradeReason(error);

  return (
    <p className={className} role="alert">
      {reason ? t(`errors.upgrade.${reason}.body`) : fallback}
      {reason && (
        <>
          {' '}
          <Link className={styles.link} to={paths.subscription()}>
            {t('errors.upgrade.seePlans')}
          </Link>
        </>
      )}
    </p>
  );
}
