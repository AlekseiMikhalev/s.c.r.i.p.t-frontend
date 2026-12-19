import { BookOpen, Check, Clapperboard, Lock, MessageCircleMore } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Progress } from '../api/schemas';
import styles from './Achievements.module.css';

type Achievement = Progress['achievements'][number];

const ICONS: Record<Achievement['kind'], ReactNode> = {
  episodes: <Clapperboard />,
  conversations: <MessageCircleMore />,
  words: <BookOpen />,
};

/** Milestone badges, earned or still locked. */
export function Achievements({ achievements }: { achievements: readonly Achievement[] }) {
  const { t } = useTranslation('learning');
  const label = ({ kind, target }: Achievement) =>
    kind === 'episodes' && target === 1
      ? t('progress.achievement.firstEpisode')
      : t(`progress.achievement.${kind}`, { count: target });

  return (
    <section className={styles.panel} aria-labelledby="achievements">
      <h2 id="achievements" className={styles.title}>
        {t('progress.achievements')}
      </h2>
      <ul className={styles.list}>
        {achievements.map((achievement) => (
          <li key={achievement.id} className={styles.badge} data-earned={achievement.earned}>
            <span className={styles.hex}>
              <span className={styles.icon} aria-hidden="true">
                {ICONS[achievement.kind]}
              </span>
              <span className={styles.label}>{label(achievement)}</span>
              <span className="visually-hidden">
                , {achievement.earned ? t('progress.earned') : t('progress.locked')}
              </span>
            </span>
            <span className={styles.mark} aria-hidden="true">
              {achievement.earned ? <Check /> : <Lock />}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
