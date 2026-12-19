import { Layers, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatLevelRange } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { Badge } from '@/shared/ui/Badge';
import type { ShowSummary } from '../api/schemas';
import styles from './ShowCard.module.css';

interface ShowCardProps {
  show: ShowSummary;
  /** Heading level inside the surrounding section. */
  headingLevel?: 'h2' | 'h3';
  /** Show the tagline and metadata (Explore) or just the title and episode count (Home). */
  detailed?: boolean;
}

/** A series card; the whole card is one link to the show (stretched-link pattern). */
export function ShowCard({ show, headingLevel: Heading = 'h3', detailed = false }: ShowCardProps) {
  const { t } = useTranslation('catalog');

  return (
    <article className={styles.card}>
      <img className={styles.image} src={show.imageUrl} alt="" loading="lazy" />
      <div className={styles.body}>
        <Heading className={styles.title}>
          <Link className={styles.link} to={paths.show(show.id)} lang={show.contentLanguage}>
            {show.title}
          </Link>
        </Heading>
        {detailed ? (
          <>
            <p className={styles.tagline}>{show.tagline}</p>
            <div className={styles.badges}>
              <Badge>{formatLevelRange(show.level)}</Badge>
              <Badge icon={<Layers size={16} aria-hidden="true" />}>
                {t('units.episodes', { ns: 'common', count: show.episodeCount })}
              </Badge>
            </div>
          </>
        ) : (
          <p className={styles.meta}>
            {t('units.season', { ns: 'common', number: 1 })} ·{' '}
            {t('units.episodes', { ns: 'common', count: show.episodeCount })}
          </p>
        )}
      </div>
      <span className={styles.play} aria-hidden="true">
        <Play />
      </span>
    </article>
  );
}
