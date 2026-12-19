import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  Clapperboard,
  Flame,
  Goal,
  Headphones,
  Layers,
  Mic,
  Play,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { ButtonLink } from '@/shared/ui/Button';
import { Meter } from '@/shared/ui/Meter';
import { ProgressRing } from '@/shared/ui/ProgressRing';
import { progressQueryOptions } from '../api/queries';
import type { Progress } from '../api/schemas';
import { Achievements } from './Achievements';
import { LearningHeader } from './LearningHeader';
import { SeriesProgress } from './SeriesProgress';
import styles from './ProgressPage.module.css';

const SKILL_ICONS: Record<keyof Progress['skills'], ReactNode> = {
  comprehension: <Headphones />,
  speaking: <Mic />,
  vocabulary: <BookOpen />,
  grammar: <Layers />,
};

const percentOf = ({ done, total }: { done: number; total: number }) =>
  total === 0 ? 0 : Math.round((done / total) * 100);

/** Overall progress: series, totals, streak, skills, achievements and what to do next. */
export function ProgressPage() {
  const { t } = useTranslation('learning');
  const { data: progress } = useSuspenseQuery(progressQueryOptions());
  const { series, totals, skills, nextGoal } = progress;
  const lang = progress.contentLanguage;
  const nextEpisode = nextGoal && paths.episode(nextGoal.showId, nextGoal.episodeId, 'briefing');
  const seriesTo = nextEpisode ?? (series ? paths.show(series.showId) : paths.explore());

  const glance = [
    { key: 'episodes', icon: <Clapperboard />, ratio: totals.episodes },
    { key: 'words', icon: <BookOpen />, ratio: totals.words },
    { key: 'grammar', icon: <Layers />, ratio: totals.grammar },
  ] as const;

  return (
    <div className={styles.page}>
      {series && <Backdrop src={series.imageUrl} mode="blur" />}
      <LearningHeader contentLanguage={lang} title={t('progress.title')} />

      <div className={styles.grid}>
        {series && (
          <Link className={styles.series} to={seriesTo}>
            <img src={series.imageUrl} alt="" className={styles.seriesImage} />
            <span className={styles.seriesText}>
              <span className="visually-hidden">
                {t('progress.continueSeries', { show: series.title })}:{' '}
              </span>
              <strong className={styles.seriesTitle} lang={lang} aria-hidden="true">
                {series.title}
              </strong>
              <span>{t('progress.season', { number: series.seasonNumber })}</span>
            </span>
            <span className={styles.seriesPlay} aria-hidden="true">
              <Play />
            </span>
          </Link>
        )}

        <section className={`${styles.panel} ${styles.glance}`} aria-labelledby="glance">
          <h2 id="glance" className={styles.title}>
            {t('progress.glance')}
          </h2>
          <div className={styles.glanceBody}>
            <ProgressRing value={progress.overall} className={styles.overall}>
              <span>{progress.overall}%</span>
              <span className={styles.overallLabel}>{t('progress.overall')}</span>
            </ProgressRing>
            <p className="visually-hidden">
              {t('progress.overall')}: {progress.overall}%
            </p>
            <ul className={styles.totals}>
              {glance.map(({ key, icon, ratio }) => (
                <li key={key} className={styles.total}>
                  <span className={styles.totalIcon} aria-hidden="true">
                    {icon}
                  </span>
                  <span className={styles.totalText}>
                    {t(`progress.${key}`, { done: ratio.done, total: ratio.total })}
                  </span>
                  <span className={styles.bar} aria-hidden="true">
                    <span
                      className={styles.fill}
                      style={{ '--value': `${percentOf(ratio)}%` } as CSSProperties}
                    />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className={`${styles.panel} ${styles.streak}`} aria-labelledby="streak">
          <h2 id="streak" className={styles.title}>
            {t('progress.streak')}
          </h2>
          <p className={styles.streakDays}>
            <Flame aria-hidden="true" />
            {t('progress.streakDays', { count: progress.streakDays })}
          </p>
          <p className={styles.streakNote}>
            {progress.streakDays > 0 ? t('progress.streakNote') : t('progress.streakStart')}
          </p>
        </section>

        {series && <SeriesProgress series={series} lang={lang} />}

        <section className={`${styles.panel} ${styles.skills}`} aria-labelledby="skills">
          <h2 id="skills" className={styles.title}>
            {t('progress.skills')}
          </h2>
          <ul className={styles.meters}>
            {(Object.keys(SKILL_ICONS) as (keyof Progress['skills'])[]).map((skill) => (
              <Meter
                key={skill}
                icon={SKILL_ICONS[skill]}
                label={t(`progress.skill.${skill}`)}
                value={skills[skill]}
              />
            ))}
          </ul>
        </section>

        <Achievements achievements={progress.achievements} />

        <section className={styles.goal} aria-labelledby="next-goal">
          {nextGoal && <img src={nextGoal.imageUrl} alt="" className={styles.goalImage} />}
          <div className={styles.goalText}>
            <h2 id="next-goal" className={styles.goalTitle}>
              <Goal aria-hidden="true" />
              {t('progress.nextGoal')}
            </h2>
            <p>
              {nextGoal ? (
                <Trans
                  t={t}
                  i18nKey="progress.goal"
                  values={{ number: nextGoal.number, title: nextGoal.title }}
                  components={{ title: <span lang={lang} /> }}
                />
              ) : (
                t('progress.allDone')
              )}
            </p>
          </div>
          <ButtonLink
            to={nextEpisode ?? paths.explore()}
            variant="primary"
            size="lg"
            className={styles.goalAction}
            trailingIcon={<ArrowRight aria-hidden="true" />}
          >
            {nextGoal ? t('progress.continue') : t('progress.explore')}
          </ButtonLink>
        </section>
      </div>
    </div>
  );
}
