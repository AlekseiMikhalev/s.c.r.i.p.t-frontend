import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { PageTitle } from '@/shared/ui/PageTitle';
import { activityQueryOptions, notificationsQueryOptions } from '../api/queries';
import styles from './ActivityPage.module.css';
import { NotificationList } from './NotificationList';
import { RecentActivityList } from './RecentActivityList';
import { WeekOverview } from './WeekOverview';

/** Notifications & activity: what's new, what the learner did, and their week. */
export function ActivityPage() {
  const { t } = useTranslation('activity');
  const { data: notifications } = useSuspenseQuery(notificationsQueryOptions());
  const { data: activity } = useSuspenseQuery(activityQueryOptions());

  return (
    <div className={styles.page}>
      <PageTitle eyebrow={t('eyebrow')} title={t('title')} />
      <div className={styles.grid}>
        <NotificationList notifications={notifications} />
        <div className={styles.side}>
          <RecentActivityList items={activity.recent} />
          <WeekOverview week={activity.week} />
        </div>
      </div>
    </div>
  );
}
