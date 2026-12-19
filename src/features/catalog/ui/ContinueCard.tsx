import { Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { minutesLeft } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import type { HomeFeed } from '../api/schemas';
import styles from './ContinueCard.module.css';

interface ContinueCardProps {
  resume: NonNullable<HomeFeed['continueWatching']>;
}

/** The episode in progress, with how far along the learner is. */
export function ContinueCard({ resume }: ContinueCardProps) {
  const { t } = useTranslation('catalog');
  const { show, episode, seasonNumber } = resume;
  const percent = Math.round(episode.progress * 100);

  return (
    <article className={styles.card}>
      <div className={styles.thumb}>
        <img src={episode.thumbnailUrl} alt="" width={120} height={120} />
        <span className={styles.play} aria-hidden="true">
          <Play />
        </span>
      </div>
      <div className={styles.body}>
        <h2 className={styles.title}>
          <Link
            className={styles.link}
            to={paths.episode(show.id, episode.id, 'watch')}
            aria-label={t('home.continueCard', { show: show.title, episode: episode.title })}
          >
            <span lang={show.contentLanguage}>{show.title}</span>
          </Link>
        </h2>
        <p className={styles.meta}>
          {t('units.seasonEpisode', {
            ns: 'common',
            season: seasonNumber,
            episode: episode.number,
          })}
        </p>
        <p className={styles.episode} lang={show.contentLanguage}>
          {episode.title}
        </p>
        <div className={styles.progressRow}>
          <progress className={styles.progress} max={100} value={percent} aria-hidden="true" />
          <span>
            {t('units.minutesLeft', {
              ns: 'common',
              count: minutesLeft(episode.durationMinutes, episode.progress),
            })}
          </span>
        </div>
      </div>
    </article>
  );
}
