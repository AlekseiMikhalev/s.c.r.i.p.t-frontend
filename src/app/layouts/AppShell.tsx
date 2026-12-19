import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { Bell, BookOpen, ChartNoAxesColumn, House, LayoutGrid } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigation } from 'react-router';
import { notificationSummaryQueryOptions } from '@/features/activity';
import { sessionQueryOptions } from '@/features/auth';
import { paths } from '@/shared/lib/paths';
import { BrandLink } from '@/shared/ui/BrandLink';
import { AccountMenu } from './AccountMenu';
import styles from './AppShell.module.css';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  /** Path prefixes that also mark this item as current (e.g. a show page belongs to Explore). */
  matches: string[];
}

/** Header, primary navigation and page container for the dashboard-like screens. */
export function AppShell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigation = useNavigation();
  const { data: user } = useSuspenseQuery(sessionQueryOptions);
  const { data: notifications } = useQuery(notificationSummaryQueryOptions());
  const unread = notifications?.unreadCount ?? 0;

  const items: NavItem[] = [
    { to: paths.home(), label: t('shell.home'), icon: <House />, matches: [paths.home()] },
    {
      to: paths.explore(),
      label: t('shell.explore'),
      icon: <LayoutGrid />,
      matches: [paths.explore(), '/shows/'],
    },
    {
      to: paths.vocabulary(),
      label: t('shell.myLearning'),
      icon: <BookOpen />,
      matches: [paths.vocabulary()],
    },
    {
      to: paths.progress(),
      label: t('shell.progress'),
      icon: <ChartNoAxesColumn />,
      matches: [paths.progress()],
    },
  ];

  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">
        {t('shell.skipToContent')}
      </a>
      <header className={styles.header}>
        <BrandLink to={paths.home()} className={styles.brand} compact />

        <nav className={styles.nav} aria-label={t('shell.primaryNav')}>
          <ul className={styles.navList}>
            {items.map((item) => {
              const current = item.matches.some((prefix) => pathname.startsWith(prefix));
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className={styles.navLink}
                    aria-current={current ? 'page' : undefined}
                  >
                    <span className={styles.navIcon} aria-hidden="true">
                      {item.icon}
                    </span>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.actions}>
          <Link
            to={paths.activity()}
            className={styles.bell}
            aria-label={
              unread > 0
                ? t('shell.notificationsUnread', { count: unread })
                : t('shell.notifications')
            }
          >
            <Bell aria-hidden="true" />
            {unread > 0 && <span className={styles.dot} aria-hidden="true" />}
          </Link>
          {user && <AccountMenu user={user} />}
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className={styles.main}
        aria-busy={navigation.state === 'loading' || undefined}
      >
        <Outlet />
      </main>
    </div>
  );
}
