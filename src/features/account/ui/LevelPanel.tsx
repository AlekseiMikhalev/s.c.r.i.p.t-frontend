import { ChartNoAxesColumnIncreasing, Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import styles from './LevelPanel.module.css';
import panel from './Panel.module.css';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
type Level = (typeof LEVELS)[number];

/** The learner's CEFR level on the A1–C2 scale, with what it means. */
export function LevelPanel({ level }: { level: Level | null }) {
  const { t } = useTranslation('account');
  const current = level ? LEVELS.indexOf(level) : -1;

  return (
    <section className={`${panel.panel} ${styles.panel}`} aria-labelledby="your-level">
      <h2 id="your-level" className={panel.title}>
        {t('level.title')}
      </h2>
      {level ? (
        <>
          <p className={styles.badge}>
            <ChartNoAxesColumnIncreasing aria-hidden="true" />
            {t('level.name', { level, name: t(`level.names.${level}`) })}
          </p>
          <ol className={styles.track} aria-label={t('level.scale')}>
            {LEVELS.map((step, index) => (
              <li
                key={step}
                className={styles.step}
                data-state={index < current ? 'done' : index === current ? 'current' : 'next'}
                aria-current={index === current ? 'step' : undefined}
              >
                {index < current ? (
                  <>
                    <Check aria-hidden="true" />
                    <span className="visually-hidden">{step}</span>
                  </>
                ) : (
                  step
                )}
              </li>
            ))}
          </ol>
          <p className={styles.description}>{t(`level.descriptions.${level}`)}</p>
        </>
      ) : (
        <p className={styles.description}>{t('level.unknown')}</p>
      )}
    </section>
  );
}
