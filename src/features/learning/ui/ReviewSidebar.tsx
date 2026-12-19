import { CalendarDays, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ProgressRing } from '@/shared/ui/ProgressRing';
import type { Vocabulary } from '../api/schemas';
import { formatInDays, upcomingReviews } from '../model/vocabulary';
import styles from './ReviewSidebar.module.css';

/** Today's review progress, the upcoming schedule and how spaced repetition works. */
export function ReviewSidebar({ vocabulary }: { vocabulary: Vocabulary }) {
  const { t, i18n } = useTranslation('learning');
  const done = vocabulary.reviewedToday;
  const left = vocabulary.queue.length;
  const total = done + left;
  const upcoming = upcomingReviews(vocabulary.words);

  return (
    <aside className={styles.side}>
      <section className={styles.panel} aria-labelledby="today-review">
        <h2 id="today-review" className={styles.title}>
          {t('today.title')}
        </h2>
        <div className={styles.today}>
          <ProgressRing value={total === 0 ? 100 : (done / total) * 100} className={styles.ring}>
            <span className={styles.ringValue}>{t('today.ring', { done, total })}</span>
            <span className={styles.ringUnit}>{t('today.ringUnit')}</span>
          </ProgressRing>
          <p className={styles.note}>
            <span className="visually-hidden">{t('today.summary', { done, total })}. </span>
            <strong>{left > 0 ? t('today.keepGoing') : t('today.doneTitle')}</strong>
            <span>{left > 0 ? t('today.remaining', { count: left }) : t('today.doneBody')}</span>
          </p>
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="schedule">
        <h2 id="schedule" className={styles.title}>
          <CalendarDays aria-hidden="true" />
          {t('schedule.title')}
        </h2>
        <h3 className={styles.subtitle}>{t('schedule.next')}</h3>
        {upcoming.length > 0 ? (
          <ul className={styles.upcoming}>
            {upcoming.map(({ inDays, count }) => (
              <li key={inDays}>
                {t('schedule.upcoming', { count, when: formatInDays(inDays, i18n.language) })}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.none}>{t('schedule.none')}</p>
        )}
      </section>

      <details className={styles.how}>
        <summary className={styles.summary}>
          <Info aria-hidden="true" />
          {t('schedule.howItWorks')}
        </summary>
        <p>{t('schedule.explanation')}</p>
      </details>
    </aside>
  );
}
