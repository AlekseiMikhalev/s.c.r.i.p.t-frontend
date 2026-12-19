import { Check, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/lib/paths';
import type { Episode } from '../api/schemas';
import styles from './EpisodeList.module.css';

interface EpisodeListProps {
  showId: string;
  contentLanguage: string;
  episodes: Episode[];
  /** The episode the learner should watch next; highlighted. */
  currentEpisodeId: string | undefined;
}

export function EpisodeList({
  showId,
  contentLanguage,
  episodes,
  currentEpisodeId,
}: EpisodeListProps) {
  const { t } = useTranslation('catalog');

  return (
    <ol className={styles.list}>
      {episodes.map((episode) => {
        const inProgress = episode.progress > 0 && episode.progress < 1;
        const watched = episode.progress >= 1;
        const current = episode.id === currentEpisodeId;
        return (
          <li key={episode.id} className={styles.item}>
            <article className={styles.card} data-current={current || undefined}>
              <img className={styles.image} src={episode.thumbnailUrl} alt="" loading="lazy" />
              <span className={styles.play} aria-hidden="true">
                {watched ? <Check /> : <Play />}
              </span>
              <div className={styles.body}>
                <p className={styles.number}>
                  {t('units.episode', { ns: 'common', number: episode.number })}
                </p>
                <h3 className={styles.title}>
                  <Link
                    className={styles.link}
                    to={paths.episode(showId, episode.id, inProgress ? 'watch' : 'character')}
                    lang={contentLanguage}
                    aria-current={current ? 'step' : undefined}
                  >
                    {episode.title}
                  </Link>
                </h3>
                <p className={styles.summary}>{episode.summary}</p>
                <p className={styles.footer}>
                  <span className={styles.duration}>
                    {t('units.minutes', { ns: 'common', count: episode.durationMinutes })}
                  </span>
                  {watched && <span>{t('show.watched')}</span>}
                  {inProgress && <span>{t('show.inProgress')}</span>}
                </p>
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
