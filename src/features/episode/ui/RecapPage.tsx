import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpenText,
  CircleCheck,
  GitFork,
  Headphones,
  Layers,
  MessageCircle,
  Mic,
  Play,
  PlayCircle,
  Target,
} from 'lucide-react';
import { useEffect } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { ButtonLink } from '@/shared/ui/Button';
import { Meter } from '@/shared/ui/Meter';
import { ProgressRing } from '@/shared/ui/ProgressRing';
import { episodeQueryOptions, recapQueryOptions, useCompleteStep } from '../api/queries';
import { EpisodeHeader } from './EpisodeHeader';
import { JourneyNav } from './JourneyNav';
import styles from './RecapPage.module.css';

const TAKEAWAY_ICONS = [<MessageCircle key="0" />, <Mic key="1" />, <GitFork key="2" />];

/** End of the episode: what happened, what was learned, how it went, and what's next. */
export function RecapPage() {
  const { t } = useTranslation('episode');
  const { showId = '', episodeId = '' } = useParams();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(showId, episodeId));
  const { data: recap } = useSuspenseQuery(recapQueryOptions(showId, episodeId));
  const { mutate: completeStep } = useCompleteStep(showId, episodeId);
  const lang = episode.contentLanguage;
  const next = episode.nextEpisode;
  const recapDone = episode.completedSteps.includes('recap');

  // Reaching the recap finishes the episode's journey (idempotent on the server).
  useEffect(() => {
    if (!recapDone) completeStep('recap');
  }, [completeStep, recapDone]);

  return (
    <div className={styles.page}>
      <Backdrop src={episode.show.heroImageUrl} mode="blur" />
      <EpisodeHeader
        episode={episode}
        subtitle={t('recap.subtitle')}
        nav={
          <JourneyNav
            showId={showId}
            episodeId={episodeId}
            current="recap"
            completed={episode.completedSteps}
          />
        }
      />

      <main id="main" className={styles.main}>
        <div className={styles.content}>
          <section className={styles.hero} aria-labelledby="recap-title">
            <Link
              to={paths.episode(showId, episodeId, 'watch')}
              className={styles.poster}
              aria-label={t('recap.rewatch', { number: episode.number })}
            >
              <img src={episode.show.heroImageUrl} alt="" />
              <span className={styles.play} aria-hidden="true">
                <Play />
              </span>
            </Link>
            <div className={styles.heroText}>
              <h1 id="recap-title" className={styles.title}>
                <CircleCheck className={styles.titleIcon} aria-hidden="true" />
                {t('recap.title')}
              </h1>
              <p className={styles.finished}>
                <Trans
                  t={t}
                  i18nKey="recap.finished"
                  values={{ number: episode.number, title: episode.title }}
                  components={{ title: <strong lang={lang} /> }}
                />
              </p>
              <p className={styles.story}>{recap.story}</p>
            </div>
          </section>

          <section aria-labelledby="recap-learned">
            <h2 id="recap-learned" className={styles.sectionTitle}>
              {t('recap.learned')}
            </h2>
            <ul className={styles.cards}>
              <li className={styles.card}>
                <BookOpenText className={styles.cardIcon} aria-hidden="true" />
                <div>
                  <h3 className={styles.cardTitle}>
                    {t('recap.vocabulary', { count: recap.learned.vocabularyCount })}
                  </h3>
                  <p className={styles.cardBody} lang={lang}>
                    {recap.learned.vocabularySample.join(', ')}…
                  </p>
                </div>
              </li>
              <li className={styles.card}>
                <Layers className={styles.cardIcon} aria-hidden="true" />
                <div>
                  <h3 className={styles.cardTitle}>{t('recap.grammar')}</h3>
                  <p className={styles.cardBody}>{recap.learned.grammar}</p>
                </div>
              </li>
              <li className={styles.card}>
                <Target className={styles.cardIcon} aria-hidden="true" />
                <div>
                  <h3 className={styles.cardTitle}>{t('recap.communication')}</h3>
                  <p className={styles.cardBody}>{recap.learned.communication}</p>
                </div>
              </li>
            </ul>
          </section>

          <div className={styles.row}>
            <section aria-labelledby="recap-performance">
              <h2 id="recap-performance" className={styles.sectionTitle}>
                {t('recap.performance')}
              </h2>
              <ul className={styles.meters}>
                <Meter
                  icon={<Headphones />}
                  label={t('recap.comprehension')}
                  value={recap.performance.comprehension}
                />
                <Meter
                  icon={<Mic />}
                  label={t('recap.speaking')}
                  value={recap.performance.speaking}
                />
                <Meter
                  icon={<Target />}
                  label={t('recap.vocabularyGrammar')}
                  value={recap.performance.vocabularyGrammar}
                />
              </ul>
            </section>

            {next && (
              <section aria-labelledby="recap-next">
                <h2 id="recap-next" className={styles.sectionTitle}>
                  {t('recap.nextUp')}
                </h2>
                <Link to={paths.episode(showId, next.id, 'briefing')} className={styles.next}>
                  <span className={styles.nextImage}>
                    <img src={next.imageUrl} alt="" />
                    <PlayCircle aria-hidden="true" />
                  </span>
                  <span>
                    <strong className={styles.nextTitle}>
                      {t('recap.nextEpisode', { number: next.number })}{' '}
                      <span lang={lang}>{next.title}</span>
                    </strong>
                    <span className={styles.cardBody}>{next.summary}</span>
                  </span>
                </Link>
              </section>
            )}
          </div>
        </div>

        <aside className={styles.side}>
          <section className={styles.panel} aria-labelledby="recap-progress">
            <h2 id="recap-progress" className={styles.panelTitle}>
              {t('recap.progress')}
            </h2>
            <div className={styles.mastery}>
              <ProgressRing value={recap.mastery}>{recap.mastery}%</ProgressRing>
              <div>
                <h3 className={styles.cardTitle}>
                  {t('recap.mastery')}
                  <span className="visually-hidden">: {recap.mastery}%</span>
                </h3>
                <p className={styles.cardBody}>{recap.masteryNote}</p>
              </div>
            </div>
          </section>

          <section className={styles.panel} aria-labelledby="recap-takeaways">
            <h2 id="recap-takeaways" className={styles.panelTitle}>
              {t('recap.takeaways')}
            </h2>
            <ul className={styles.takeaways}>
              {recap.takeaways.map((takeaway, index) => (
                <li key={takeaway}>
                  <span className={styles.takeawayIcon} aria-hidden="true">
                    {TAKEAWAY_ICONS[index % TAKEAWAY_ICONS.length]}
                  </span>
                  {takeaway}
                </li>
              ))}
            </ul>
          </section>

          {next ? (
            <ButtonLink
              to={paths.episode(showId, next.id, 'briefing')}
              variant="primary"
              size="lg"
              className={styles.continue}
              icon={<PlayCircle aria-hidden="true" />}
              trailingIcon={<ArrowRight aria-hidden="true" />}
            >
              {t('recap.continueNext', { number: next.number })}
            </ButtonLink>
          ) : (
            <ButtonLink
              to={paths.show(showId)}
              variant="primary"
              size="lg"
              className={styles.continue}
              trailingIcon={<ArrowRight aria-hidden="true" />}
            >
              {t('recap.backToShow', { show: episode.show.title })}
            </ButtonLink>
          )}
        </aside>
      </main>
    </div>
  );
}
