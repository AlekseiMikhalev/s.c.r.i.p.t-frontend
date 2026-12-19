import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { paths } from '@/shared/lib/paths';
import type { EpisodeDetail } from '../api/schemas';
import { BackLink } from './BackLink';
import styles from './EpisodeHeader.module.css';

interface EpisodeHeaderProps {
  episode: EpisodeDetail;
  /** What this screen is, e.g. "Interactive Practice"; defaults to the episode title. */
  subtitle?: string;
  /** Centre: usually the journey steps. */
  nav?: ReactNode;
  /** Right: screen-specific controls. */
  actions?: ReactNode;
}

/** Top bar of the immersive episode screens. */
export function EpisodeHeader({ episode, subtitle, nav, actions }: EpisodeHeaderProps) {
  const { t } = useTranslation('episode');
  return (
    <header className={styles.header}>
      <div className={styles.title}>
        <BackLink to={paths.show(episode.show.id)} iconOnly>
          {t('back', { show: episode.show.title })}
        </BackLink>
        <p className={styles.text}>
          <strong lang={episode.contentLanguage}>{episode.show.title}</strong>
          <span>
            {t('header.subtitle', {
              season: episode.seasonNumber,
              episode: episode.number,
              title: subtitle ?? episode.title,
            })}
          </span>
        </p>
      </div>
      {nav}
      <div className={styles.actions}>{actions}</div>
    </header>
  );
}
