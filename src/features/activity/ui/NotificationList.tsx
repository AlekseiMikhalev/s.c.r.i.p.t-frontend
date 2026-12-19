import { CalendarDays, ChevronRight, Flame, Lightbulb, TrendingUp, Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { safeRedirect } from '@/shared/lib/safeRedirect';
import { useMarkRead } from '../api/queries';
import type { Notification } from '../api/schemas';
import { formatAgo } from '../model/time';
import page from './ActivityPage.module.css';
import styles from './NotificationList.module.css';

const ICONS: Record<Notification['kind'], ReactNode> = {
  streak: <Flame />,
  achievement: <Trophy />,
  episode: <CalendarDays />,
  progress: <TrendingUp />,
  reminder: <Lightbulb />,
};

interface NotificationListProps {
  notifications: { unreadCount: number; items: Notification[] };
}

/** Notifications, newest first; opening one marks it read. */
export function NotificationList({ notifications }: NotificationListProps) {
  const { t, i18n } = useTranslation('activity');
  const markRead = useMarkRead();
  const { items, unreadCount } = notifications;

  return (
    <section className={page.panel} aria-labelledby="notifications">
      <div className={page.panelHeader}>
        <h2 id="notifications" className={page.title}>
          {t('notifications.title')}{' '}
          <span className="visually-hidden">
            ({t('notifications.unread', { count: unreadCount })})
          </span>
        </h2>
        <button
          type="button"
          className={styles.markAll}
          disabled={unreadCount === 0}
          onClick={() => {
            markRead.mutate(null);
          }}
        >
          {t('notifications.markAll')}
        </button>
      </div>
      {items.length === 0 ? (
        <p className={styles.empty}>{t('notifications.empty')}</p>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => {
            const link = item.link === null ? '' : safeRedirect(item.link, '');
            const content = (
              <>
                <span className={styles.icon} aria-hidden="true">
                  {ICONS[item.kind]}
                </span>
                <span className={styles.text}>
                  {!item.read && <span className="visually-hidden">{t('notifications.new')}:</span>}
                  {!item.read && ' '}
                  <strong className={styles.itemTitle}>{item.title}</strong>{' '}
                  <span className={styles.body}>{item.body}</span>
                </span>{' '}
                <time className={styles.time} dateTime={item.createdAt}>
                  {formatAgo(item.createdAt, i18n.language)}
                </time>
                {link && <ChevronRight className={styles.chevron} aria-hidden="true" />}
              </>
            );
            return (
              <li key={item.id} className={styles.item} data-read={item.read}>
                {link ? (
                  <Link
                    className={styles.row}
                    to={link}
                    onClick={() => {
                      if (!item.read) markRead.mutate(item.id);
                    }}
                  >
                    {content}
                  </Link>
                ) : (
                  <div className={styles.row}>{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
