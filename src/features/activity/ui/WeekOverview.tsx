import { BookOpen, ChartNoAxesCombined, Mic, Play } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Activity } from '../api/schemas';
import { weekday } from '../model/time';
import page from './ActivityPage.module.css';
import styles from './WeekOverview.module.css';

/** The last seven days: headline numbers and minutes learned per day. */
export function WeekOverview({ week }: { week: Activity['week'] }) {
  const { t, i18n } = useTranslation('activity');
  const max = Math.max(1, ...week.days.map((day) => day.minutes));
  const signed = new Intl.NumberFormat(i18n.language, { signDisplay: 'exceptZero' });

  const stats: { key: string; icon: ReactNode; value: string; label: string }[] = [
    {
      key: 'episodes',
      icon: <Play />,
      value: String(week.episodes),
      label: t('week.episodes', { count: week.episodes }),
    },
    {
      key: 'speaking',
      icon: <Mic />,
      value: t('week.minutes', { count: week.speakingMinutes }),
      label: t('week.speaking'),
    },
    {
      key: 'words',
      icon: <BookOpen />,
      value: String(week.wordsLearned),
      label: t('week.words', { count: week.wordsLearned }),
    },
    {
      key: 'progress',
      icon: <ChartNoAxesCombined />,
      value: `${signed.format(week.progressDelta)}%`,
      label: t('week.progress'),
    },
  ];

  return (
    <section className={page.panel} aria-labelledby="week-overview">
      <h2 id="week-overview" className={page.title}>
        {t('week.title')} <span className={styles.range}>{t('week.range')}</span>
      </h2>
      <ul className={styles.stats}>
        {stats.map(({ key, icon, value, label }) => (
          <li key={key} className={styles.stat}>
            <span className={styles.statIcon} aria-hidden="true">
              {icon}
            </span>
            <strong className={styles.value}>{value}</strong>{' '}
            <span className={styles.label}>{label}</span>
          </li>
        ))}
      </ul>

      <figure className={styles.figure}>
        <figcaption className="visually-hidden">{t('week.chart')}</figcaption>
        <div className={styles.chart} aria-hidden="true">
          {week.days.map((day, index) => (
            <div key={day.date} className={styles.column}>
              <span className={styles.track}>
                <span
                  className={styles.bar}
                  data-today={index === week.days.length - 1}
                  style={{ '--value': `${(day.minutes / max) * 100}%` } as CSSProperties}
                >
                  <span className={styles.tip}>{t('week.minutes', { count: day.minutes })}</span>
                </span>
              </span>
              <span className={styles.day}>{weekday(day.date, i18n.language)}</span>
            </div>
          ))}
        </div>
        <table className="visually-hidden">
          <thead>
            <tr>
              <th scope="col">{t('week.day')}</th>
              <th scope="col">{t('week.minutesLearned')}</th>
            </tr>
          </thead>
          <tbody>
            {week.days.map((day) => (
              <tr key={day.date}>
                <th scope="row">{weekday(day.date, i18n.language)}</th>
                <td>{day.minutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    </section>
  );
}
