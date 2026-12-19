import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  ChartNoAxesColumn,
  Clock,
  GraduationCap,
  Info,
  Layers,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';
import { formatLevelRange } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { Tabs } from '@/shared/ui/Tabs';
import { showQueryOptions, useToggleMyLearning } from '../api/queries';
import { nextEpisode } from '../model/nextEpisode';
import { EpisodeList } from './EpisodeList';
import styles from './ShowPage.module.css';

const TABS = ['episodes', 'about', 'focus'] as const;
type Tab = (typeof TABS)[number];
const isTab = (value: string | null): value is Tab => TABS.some((tab) => tab === value);

export function ShowPage() {
  const { t } = useTranslation('catalog');
  const { showId = '' } = useParams();
  const { data: show } = useSuspenseQuery(showQueryOptions(showId));
  const toggle = useToggleMyLearning(showId);
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab');
  const tab: Tab = isTab(tabParam) ? tabParam : 'episodes';

  const next = nextEpisode(show);
  const firstSeason = show.seasons[0];
  const episodes = firstSeason?.episodes ?? [];
  const firstEpisode = episodes[0];
  const levelNames = [show.level.min, show.level.max]
    .filter((level, index, all) => all.indexOf(level) === index)
    .map((level) => t(`levels.${level}`, { ns: 'common' }))
    .join('–');

  return (
    <div className={styles.page}>
      <Backdrop src={show.heroImageUrl} />

      <Link className={styles.back} to={paths.explore()}>
        <ArrowLeft aria-hidden="true" />
        {t('show.back')}
      </Link>

      <section className={styles.intro} aria-labelledby="show-title">
        <h1 id="show-title" className={styles.title} lang={show.contentLanguage}>
          {show.title}
        </h1>
        <p className={styles.meta}>
          {t('show.meta', {
            season: firstSeason?.number ?? 1,
            episodes: t('units.episodes', { ns: 'common', count: show.episodeCount }),
          })}
        </p>
        <p className={styles.description}>{show.description}</p>

        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt className={styles.factIcon}>
              <ChartNoAxesColumn aria-hidden="true" />
              <span className="visually-hidden">{t('show.level')}</span>
            </dt>
            <dd>
              <strong>{formatLevelRange(show.level)}</strong>
              <span>{levelNames}</span>
            </dd>
          </div>
          <div className={styles.fact}>
            <dt className={styles.factIcon}>
              <Layers aria-hidden="true" />
              <span className="visually-hidden">{t('show.category')}</span>
            </dt>
            <dd>
              <strong>
                {show.categories.map((category) => t(`categories.${category}`)).join(', ')}
              </strong>
              <span>{show.topics}</span>
            </dd>
          </div>
          <div className={styles.fact}>
            <dt className={styles.factIcon}>
              <Clock aria-hidden="true" />
              <span className="visually-hidden">{t('show.perEpisodeLabel')}</span>
            </dt>
            <dd>
              <strong>{t('show.perEpisode', { minutes: show.minutesPerEpisode })}</strong>
              <span aria-hidden="true">{t('show.perEpisodeLabel')}</span>
            </dd>
          </div>
        </dl>

        <div className={styles.actions}>
          {next ? (
            <ButtonLink
              to={paths.episode(
                show.id,
                next.episode.id,
                next.mode === 'continue' ? 'watch' : 'character',
              )}
              variant="primary"
              size="lg"
              icon={<Play aria-hidden="true" />}
            >
              {t(next.mode === 'continue' ? 'show.continue' : 'show.start', {
                number: next.episode.number,
              })}
            </ButtonLink>
          ) : (
            firstEpisode && (
              <ButtonLink
                to={paths.episode(show.id, firstEpisode.id, 'watch')}
                variant="primary"
                size="lg"
                icon={<RotateCcw aria-hidden="true" />}
              >
                {t('show.rewatch')}
              </ButtonLink>
            )
          )}
          <Button
            size="lg"
            aria-pressed={show.inMyLearning}
            icon={
              show.inMyLearning ? (
                <BookmarkCheck aria-hidden="true" />
              ) : (
                <Bookmark aria-hidden="true" />
              )
            }
            onClick={() => {
              toggle.mutate(!show.inMyLearning);
            }}
          >
            {t(show.inMyLearning ? 'show.inLearning' : 'show.addToLearning')}
          </Button>
        </div>
      </section>

      <Tabs
        className={styles.tabs}
        label={t('show.sections')}
        value={tab}
        onChange={(value) => {
          const nextParams = new URLSearchParams(params);
          if (value === 'episodes') nextParams.delete('tab');
          else nextParams.set('tab', value);
          setParams(nextParams, { replace: true, preventScrollReset: true });
        }}
        items={[
          { value: 'episodes', label: t('show.tabs.episodes'), icon: <Play /> },
          { value: 'about', label: t('show.tabs.about'), icon: <Info /> },
          { value: 'focus', label: t('show.tabs.focus'), icon: <GraduationCap /> },
        ]}
      >
        {tab === 'episodes' && (
          <EpisodeList
            showId={show.id}
            contentLanguage={show.contentLanguage}
            episodes={episodes}
            currentEpisodeId={next?.episode.id}
          />
        )}
        {tab === 'about' && <p className={styles.prose}>{show.about}</p>}
        {tab === 'focus' && (
          <div className={styles.prose}>
            <p>{t('show.focusIntro')}</p>
            <ul>
              {show.learningFocus.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}
      </Tabs>
    </div>
  );
}
