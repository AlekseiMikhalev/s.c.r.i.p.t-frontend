import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpenText,
  ChartNoAxesColumn,
  Clock,
  Info,
  Layers,
  MessageCircle,
  Play,
  PlayCircle,
  Sparkles,
  Target,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';
import { formatLevelRange } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { Badge } from '@/shared/ui/Badge';
import { ButtonLink } from '@/shared/ui/Button';
import { FeatureList } from '@/shared/ui/FeatureList';
import { Tabs } from '@/shared/ui/Tabs';
import { episodeQueryOptions } from '../api/queries';
import { formatClock } from '../model/playback';
import { BackLink } from './BackLink';
import styles from './BriefingPage.module.css';

const TABS = ['overview', 'moments', 'vocabulary', 'grammar'] as const;
type Tab = (typeof TABS)[number];
const isTab = (value: string | null): value is Tab => TABS.some((tab) => tab === value);
const OBJECTIVE_ICONS = [<MessageCircle key="0" />, <Target key="1" />, <Layers key="2" />];

/** What the episode is about and what the learner will practise, before pressing play. */
export function BriefingPage() {
  const { t } = useTranslation('episode');
  const { showId = '', episodeId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(showId, episodeId));
  const tabParam = params.get('tab');
  const tab: Tab = isTab(tabParam) ? tabParam : 'overview';
  const watch = paths.episode(showId, episodeId, 'watch');
  const lang = episode.contentLanguage;
  const started = episode.completedSteps.length > 0;

  return (
    <div className={styles.page}>
      <Backdrop src={episode.show.heroImageUrl} mode="blur" />
      <BackLink to={paths.show(showId)}>{t('back', { show: episode.show.title })}</BackLink>

      <div className={styles.layout}>
        {/* Title first in reading order; the grid puts the media on the left. */}
        <div className={styles.info}>
          <p className={styles.show} lang={lang}>
            {episode.show.title}
          </p>
          <h1 className={styles.title}>
            {t('briefing.episode', { number: episode.number })}
            <span className={styles.episodeTitle} lang={lang}>
              {episode.title}
            </span>
          </h1>
          <p className={styles.synopsis} lang={lang}>
            {episode.synopsis}
          </p>
          <p className={styles.badges}>
            <Badge icon={<ChartNoAxesColumn size={20} aria-hidden="true" />}>
              {formatLevelRange(episode.level)}
            </Badge>
            <Badge icon={<Clock size={20} aria-hidden="true" />}>
              {t('briefing.duration', { minutes: episode.durationMinutes })}
            </Badge>
            <Badge icon={<Layers size={20} aria-hidden="true" />}>{episode.topic}</Badge>
          </p>

          <section className={styles.panel} aria-labelledby="briefing-objectives">
            <h2 id="briefing-objectives" className={styles.panelTitle}>
              {t('briefing.youWill')}
            </h2>
            <FeatureList
              variant="list"
              items={episode.objectives.map((objective, index) => ({
                id: String(index),
                icon: OBJECTIVE_ICONS[index % OBJECTIVE_ICONS.length],
                title: objective,
              }))}
            />
          </section>

          <ButtonLink
            to={watch}
            variant="primary"
            size="lg"
            className={styles.start}
            icon={<PlayCircle aria-hidden="true" />}
            trailingIcon={<ArrowRight aria-hidden="true" />}
          >
            {started
              ? t('briefing.resume', { number: episode.number })
              : t('briefing.start', { number: episode.number })}
          </ButtonLink>
        </div>
        <div className={styles.media}>
          <Link
            to={watch}
            className={styles.poster}
            aria-label={t('briefing.play', { number: episode.number })}
          >
            <img src={episode.show.heroImageUrl} alt="" />
            <span className={styles.playIcon} aria-hidden="true">
              <Play />
            </span>
          </Link>

          <Tabs
            className={styles.tabs}
            label={t('briefing.tabs.label')}
            value={tab}
            onChange={(value) => {
              const next = new URLSearchParams(params);
              if (value === 'overview') next.delete('tab');
              else next.set('tab', value);
              setParams(next, { replace: true, preventScrollReset: true });
            }}
            items={[
              { value: 'overview', label: t('briefing.tabs.overview'), icon: <Info /> },
              { value: 'moments', label: t('briefing.tabs.moments'), icon: <PlayCircle /> },
              {
                value: 'vocabulary',
                label: t('briefing.tabs.vocabulary', { count: episode.vocabulary.length }),
                icon: <BookOpenText />,
              },
              { value: 'grammar', label: t('briefing.tabs.grammar'), icon: <Sparkles /> },
            ]}
          >
            {tab === 'overview' && (
              <>
                <h2 className={styles.panelTitle}>{t('briefing.summary')}</h2>
                <p className={styles.prose}>{episode.summary}</p>
              </>
            )}
            {tab === 'moments' && (
              <ol className={styles.moments}>
                {episode.keyMoments.map((moment) => {
                  const time = formatClock(moment.atSeconds);
                  return (
                    <li key={moment.atSeconds}>
                      <Link
                        className={styles.moment}
                        to={`${watch}?t=${moment.atSeconds}`}
                        aria-label={t('briefing.watchFrom', { time, title: moment.title })}
                      >
                        <time className={styles.time}>{time}</time>
                        {moment.title}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
            {tab === 'vocabulary' && (
              <dl className={styles.terms}>
                {episode.vocabulary.map((term) => (
                  <div key={term.id} className={styles.term}>
                    <dt lang={lang}>{term.term}</dt>
                    <dd>
                      <span className={styles.pos}>({term.partOfSpeech})</span> {term.meaning}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {tab === 'grammar' && (
              <>
                <h2 className={styles.panelTitle} lang={lang}>
                  {episode.grammarFocus.title}
                </h2>
                <p className={styles.prose}>{episode.grammarFocus.explanation}</p>
                <ul className={styles.examples}>
                  {episode.grammarFocus.examples.map((example) => (
                    <li key={example.text}>
                      <strong lang={lang}>{example.text}</strong> <em>({example.translation})</em>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Tabs>
        </div>
      </div>
    </div>
  );
}
