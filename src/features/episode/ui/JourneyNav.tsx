import { CircleCheck, Clapperboard, MessagesSquare, Signpost, Trophy } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { JOURNEY_STEPS, type JourneyStep } from '../api/schemas';
import styles from './JourneyNav.module.css';

const ICONS: Record<JourneyStep, ReactNode> = {
  watch: <Clapperboard />,
  practice: <MessagesSquare />,
  decide: <Signpost />,
  recap: <Trophy />,
};

interface JourneyNavProps {
  showId: string;
  episodeId: string;
  current: JourneyStep;
  completed: readonly JourneyStep[];
}

/** Watch → Practice → Choose → Recap. Every stage stays reachable; finished ones are ticked. */
export function JourneyNav({ showId, episodeId, current, completed }: JourneyNavProps) {
  const { t } = useTranslation('episode');
  return (
    <nav className={styles.nav} aria-label={t('journey.label')}>
      <ol className={styles.list}>
        {JOURNEY_STEPS.map((step) => {
          const done = completed.includes(step);
          const label = t(`journey.${step}`);
          return (
            <li key={step}>
              <Link
                className={styles.step}
                to={paths.episode(showId, episodeId, step)}
                aria-current={step === current ? 'step' : undefined}
                aria-label={done ? t('journey.done', { step: label }) : undefined}
              >
                <span className={styles.icon} aria-hidden="true">
                  {done ? <CircleCheck /> : ICONS[step]}
                </span>
                <span className={styles.label}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
