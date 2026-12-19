import { Layers, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatLevelRange } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { Badge } from '@/shared/ui/Badge';
import { ButtonLink } from '@/shared/ui/Button';
import type { ShowSummary } from '../api/schemas';
import styles from './FeaturedShow.module.css';

interface FeaturedShowProps {
  show: ShowSummary;
}

/** The large Explore card for the featured series, with a direct "start" action. */
export function FeaturedShow({ show }: FeaturedShowProps) {
  const { t } = useTranslation('catalog');

  return (
    <article className={styles.card}>
      <img className={styles.image} src={show.heroImageUrl} alt="" />
      <div className={styles.body}>
        <h2 className={styles.title}>
          <Link className={styles.link} to={paths.show(show.id)} lang={show.contentLanguage}>
            {show.title}
          </Link>
        </h2>
        <p className={styles.tagline}>{show.tagline}</p>
        <div className={styles.badges}>
          <Badge>{formatLevelRange(show.level)}</Badge>
          <Badge icon={<Layers size={16} aria-hidden="true" />}>
            {t('units.episodes', { ns: 'common', count: show.episodeCount })}
          </Badge>
        </div>
        {show.firstEpisodeId && (
          <ButtonLink
            className={styles.start}
            to={paths.episode(show.id, show.firstEpisodeId, 'character')}
            variant="primary"
            size="lg"
            icon={<Play aria-hidden="true" />}
          >
            {t('explore.startSeason', { number: 1 })}
          </ButtonLink>
        )}
      </div>
    </article>
  );
}
