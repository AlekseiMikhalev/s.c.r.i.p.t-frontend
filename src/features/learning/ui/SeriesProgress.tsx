import { Circle, CircleCheck, CirclePlay } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/lib/paths';
import type { Progress } from '../api/schemas';
import styles from './SeriesProgress.module.css';

type Status = NonNullable<Progress['series']>['episodes'][number]['status'];

const ICONS: Record<Status, ReactNode> = {
  completed: <CircleCheck />,
  current: <CirclePlay />,
  upcoming: <Circle />,
};

interface SeriesProgressProps {
  series: NonNullable<Progress['series']>;
  lang: string;
}

/** The season's episodes with where the learner is; each opens the episode briefing. */
export function SeriesProgress({ series, lang }: SeriesProgressProps) {
  const { t } = useTranslation('learning');
  return (
    <section className={styles.panel} aria-labelledby="series-progress">
      <h2 id="series-progress" className={styles.title}>
        {t('progress.series')}
      </h2>
      <ol className={styles.list}>
        {series.episodes.map((episode) => (
          <li key={episode.id}>
            <Link
              className={styles.episode}
              data-status={episode.status}
              to={paths.episode(series.showId, episode.id, 'briefing')}
              aria-current={episode.status === 'current' ? 'step' : undefined}
            >
              <span className={styles.icon} aria-hidden="true">
                {ICONS[episode.status]}
              </span>
              <span className={styles.number}>
                {t('progress.episode', { number: episode.number })}
              </span>{' '}
              <span className={styles.name} lang={lang}>
                {episode.title}
              </span>
              <span className="visually-hidden">,</span>{' '}
              <span className={episode.status === 'upcoming' ? 'visually-hidden' : styles.status}>
                {t(`progress.status.${episode.status}`)}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
