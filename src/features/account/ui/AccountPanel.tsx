import { Bell, ChevronRight, Crown, LogOut, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useSignOut } from '@/features/auth';
import { paths } from '@/shared/lib/paths';
import styles from './AccountPanel.module.css';
import panel from './Panel.module.css';

/** Sign-in identity, links to billing and notifications, and signing out. */
export function AccountPanel({ email }: { email: string }) {
  const { t } = useTranslation('account');
  const navigate = useNavigate();
  const signOut = useSignOut();

  return (
    <section className={`${panel.panel} ${styles.panel}`} aria-labelledby="account-access">
      <h2 id="account-access" className={panel.title}>
        {t('access.title')}
      </h2>
      <ul className={`${panel.rows} ${styles.rows}`}>
        <li>
          <div className={panel.row}>
            <span className={panel.rowIcon} aria-hidden="true">
              <UserRound />
            </span>
            <span className={panel.rowText}>
              <span className={panel.rowLabel}>{t('access.account')}</span>
              <span className={panel.rowDetail}>{email}</span>
            </span>
          </div>
        </li>
        <li>
          <Link className={panel.row} to={paths.subscription()}>
            <span className={panel.rowIcon} aria-hidden="true">
              <Crown />
            </span>
            <span className={panel.rowText}>
              <span className={panel.rowLabel}>{t('access.subscription')}</span>
              <span className={panel.rowDetail}>{t('access.subscriptionHint')}</span>
            </span>
            <ChevronRight className={panel.chevron} aria-hidden="true" />
          </Link>
        </li>
        <li>
          <Link className={panel.row} to={paths.activity()}>
            <span className={panel.rowIcon} aria-hidden="true">
              <Bell />
            </span>
            <span className={panel.rowText}>
              <span className={panel.rowLabel}>{t('access.activity')}</span>
              <span className={panel.rowDetail}>{t('access.activityHint')}</span>
            </span>
            <ChevronRight className={panel.chevron} aria-hidden="true" />
          </Link>
        </li>
        <li>
          <button
            type="button"
            className={panel.row}
            disabled={signOut.isPending}
            onClick={() => {
              signOut.mutate(undefined, {
                onSuccess: () => void navigate(paths.signIn(), { replace: true }),
              });
            }}
          >
            <span className={panel.rowIcon} aria-hidden="true">
              <LogOut />
            </span>
            <span className={panel.rowText}>
              <span className={panel.rowLabel}>{t('access.signOut')}</span>
            </span>
          </button>
        </li>
      </ul>
    </section>
  );
}
