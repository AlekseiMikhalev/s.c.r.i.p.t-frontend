import { Bell, Crown, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';
import { paths } from '@/shared/lib/paths';
import styles from './AccountLayout.module.css';

/** Section navigation shared by the account screens: profile, subscription and activity. */
export function AccountLayout() {
  const { t } = useTranslation();
  const items = [
    { to: paths.profile(), label: t('shell.navProfile'), icon: <UserRound /> },
    { to: paths.subscription(), label: t('shell.navSubscription'), icon: <Crown /> },
    { to: paths.activity(), label: t('shell.navActivity'), icon: <Bell /> },
  ];

  return (
    <div className={styles.layout}>
      <nav className={styles.nav} aria-label={t('shell.accountNav')}>
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.to}>
              <NavLink className={styles.link} to={item.to}>
                <span className={styles.icon} aria-hidden="true">
                  {item.icon}
                </span>
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <Outlet />
    </div>
  );
}
