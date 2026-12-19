import { BookOpen, Goal, Mic, Play } from 'lucide-react';
import type { ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import type { RecentActivity } from '../api/schemas';
import { formatWhen } from '../model/time';
import page from './ActivityPage.module.css';
import styles from './RecentActivityList.module.css';

const ICONS: Record<RecentActivity['kind'], ReactNode> = {
  episode: <Play />,
  speaking: <Mic />,
  vocabulary: <BookOpen />,
  streak: <Goal />,
};

function Description({ item }: { item: RecentActivity }) {
  const { t } = useTranslation('activity');
  const strong = { strong: <strong /> };
  switch (item.kind) {
    case 'episode':
      return (
        <Trans
          t={t}
          i18nKey="recent.episode"
          values={{ number: item.episode.number, title: item.episode.title }}
          components={strong}
        />
      );
    case 'speaking':
      return t('recent.speaking', { count: item.minutes });
    case 'vocabulary':
      return <Trans t={t} i18nKey="recent.vocabulary" count={item.count} components={strong} />;
    case 'streak':
      return <Trans t={t} i18nKey="recent.streak" count={item.days} components={strong} />;
  }
}

/** The learner's latest activity, as a timeline. */
export function RecentActivityList({ items }: { items: RecentActivity[] }) {
  const { t, i18n } = useTranslation('activity');
  return (
    <section className={page.panel} aria-labelledby="recent-activity">
      <h2 id="recent-activity" className={page.title}>
        {t('recent.title')}
      </h2>
      {items.length === 0 ? (
        <p className={styles.empty}>{t('recent.empty')}</p>
      ) : (
        <ol className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={styles.item}>
              <span className={styles.icon} aria-hidden="true">
                {ICONS[item.kind]}
              </span>
              <span className={styles.text}>
                <Description item={item} />
              </span>
              <time className={styles.time} dateTime={item.at}>
                {formatWhen(item.at, i18n.language)}
              </time>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
