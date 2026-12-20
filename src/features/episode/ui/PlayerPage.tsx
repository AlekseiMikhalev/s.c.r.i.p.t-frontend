import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Captions,
  Gauge,
  Maximize,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { Button } from '@/shared/ui/Button';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import {
  episodeQueryOptions,
  scriptQueryOptions,
  useCompleteStep,
  useSavePosition,
  useToggleSavedTerm,
} from '../api/queries';
import {
  cueAt,
  formatClock,
  PLAYBACK_RATES,
  parseStartTime,
  SUBTITLE_MODES,
  type SubtitleMode,
} from '../model/playback';
import { EpisodeHeader } from './EpisodeHeader';
import styles from './PlayerPage.module.css';
import { Subtitles } from './Subtitles';
import { TranscriptPanel } from './TranscriptPanel';
import { usePlayback } from './usePlayback';
import { WordCard } from './WordCard';

/** The cinematic player: the episode with interactive subtitles, word lookup and a transcript. */
export function PlayerPage() {
  const { t } = useTranslation('episode');
  const { showId = '', episodeId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(showId, episodeId));
  const { data: script } = useSuspenseQuery(scriptQueryOptions(showId, episodeId));
  const completeStep = useCompleteStep(showId, episodeId);
  const savePosition = useSavePosition(showId, episodeId);
  const toggleSaved = useToggleSavedTerm(showId, episodeId);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const transcriptId = useId();
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>('both');
  const [termId, setTermId] = useState<string | null>(null);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  const playback = usePlayback({
    durationSeconds: script.durationSeconds,
    startAt: parseStartTime(params.get('t'), script.durationSeconds) ?? script.resumeAtSeconds,
    videoRef,
    hasVideo: script.videoUrl !== null,
  });
  const { time, playing, ended, timeRef } = playback;
  const cue = cueAt(script.cues, time);
  const term = script.terms.find((candidate) => candidate.id === termId);
  const lang = episode.contentLanguage;
  const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled;

  // Remember where the learner stopped: on pause, when leaving the player and when the tab is
  // closed or hidden (the request is sent with keepalive, so it survives the page).
  const { mutate: save } = savePosition;
  const playedRef = useRef(false);
  useEffect(() => {
    if (playing) playedRef.current = true;
    else if (playedRef.current) save(timeRef.current);
  }, [playing, save, timeRef]);
  useEffect(() => {
    const saveOnExit = () => {
      if (playedRef.current) save(timeRef.current);
    };
    window.addEventListener('pagehide', saveOnExit);
    return () => {
      window.removeEventListener('pagehide', saveOnExit);
      saveOnExit();
    };
  }, [save, timeRef]);

  const closeWord = () => {
    setTermId(null);
    openerRef.current?.focus();
  };

  const toPractice = () => {
    completeStep.mutate('watch', {
      onSuccess: () => void navigate(paths.episode(showId, episodeId, 'practice')),
    });
  };

  return (
    <div ref={containerRef} className={styles.player}>
      <h1 className="visually-hidden">
        {episode.show.title}, {t('briefing.episode', { number: episode.number })}: {episode.title}
      </h1>
      <div className={styles.stage}>
        {script.videoUrl ? (
          // Captions come from the API and are rendered as interactive subtitles below.
          // eslint-disable-next-line jsx-a11y/media-has-caption -- see above
          <video
            ref={videoRef}
            className={styles.media}
            src={script.videoUrl}
            poster={script.posterUrl}
            playsInline
          />
        ) : (
          <img className={styles.media} src={script.posterUrl} alt={t('player.poster')} />
        )}
      </div>

      <EpisodeHeader
        episode={episode}
        actions={
          <>
            <label className={styles.select}>
              <Captions aria-hidden="true" />
              <span className="visually-hidden">{t('player.subtitles')}</span>
              <select
                value={subtitleMode}
                onChange={(event) => {
                  const mode = SUBTITLE_MODES.find((value) => value === event.target.value);
                  if (mode) setSubtitleMode(mode);
                }}
              >
                {SUBTITLE_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {t(`player.subtitleModes.${mode}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.select}>
              <Gauge aria-hidden="true" />
              <span className="visually-hidden">{t('player.speed')}</span>
              <select
                value={playback.rate}
                onChange={(event) => {
                  playback.setRate(Number(event.target.value));
                }}
              >
                {PLAYBACK_RATES.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate.toFixed(rate === 1 ? 1 : 2)}×
                  </option>
                ))}
              </select>
            </label>
            {canFullscreen && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={t('player.fullscreen')}
                onClick={() => {
                  if (document.fullscreenElement) void document.exitFullscreen();
                  else void containerRef.current?.requestFullscreen();
                }}
              >
                <Maximize aria-hidden="true" />
              </button>
            )}
          </>
        }
      />

      <main id="main" className={styles.main}>
        <div className={styles.overlay}>
          {transcriptOpen && (
            <TranscriptPanel
              id={transcriptId}
              cues={script.cues}
              lang={lang}
              currentCueId={cue?.id}
              onSeek={playback.seek}
              onClose={() => {
                setTranscriptOpen(false);
              }}
            />
          )}
          {term && (
            <WordCard
              term={term}
              lang={lang}
              saved={script.savedTermIds.includes(term.id)}
              onToggleSaved={() => {
                toggleSaved.mutate({
                  termId: term.id,
                  saved: !script.savedTermIds.includes(term.id),
                });
              }}
              onClose={closeWord}
            />
          )}
        </div>

        {ended && (
          <div className={styles.finished} role="status">
            <p className={styles.finishedTitle}>{t('player.finished')}</p>
            <Button
              variant="primary"
              size="lg"
              trailingIcon={<ArrowRight aria-hidden="true" />}
              disabled={completeStep.isPending}
              onClick={toPractice}
            >
              {t('player.toPractice')}
            </Button>
          </div>
        )}

        <div className={styles.bottom}>
          <Subtitles
            cue={cue}
            mode={subtitleMode}
            lang={lang}
            activeTermId={termId}
            onTerm={(id, opener) => {
              openerRef.current = opener;
              playback.pause();
              setTermId(id);
            }}
          />
          {completeStep.isError && (
            <ErrorNotice
              className={styles.alert}
              error={completeStep.error}
              fallback={t('error')}
            />
          )}

          <div className={styles.controls}>
            <button
              type="button"
              className={styles.playButton}
              aria-label={playing ? t('player.pause') : t('player.play')}
              onClick={playing ? playback.pause : playback.play}
            >
              {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={t('player.back10')}
              onClick={() => {
                playback.seek(time - 10);
              }}
            >
              <RotateCcw aria-hidden="true" />
            </button>
            <div className={styles.timeline}>
              <input
                type="range"
                className={styles.range}
                min={0}
                max={script.durationSeconds}
                step={1}
                value={Math.floor(time)}
                aria-label={t('player.seek')}
                aria-valuetext={t('player.position', {
                  current: formatClock(time),
                  total: formatClock(script.durationSeconds),
                })}
                onChange={(event) => {
                  playback.seek(Number(event.target.value));
                }}
              />
              <span className={styles.time} aria-hidden="true">
                {formatClock(time)} / {formatClock(script.durationSeconds)}
              </span>
            </div>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={t('player.mute')}
              aria-pressed={playback.muted}
              onClick={() => {
                playback.setMuted(!playback.muted);
              }}
            >
              {playback.muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={t('player.transcript')}
              aria-expanded={transcriptOpen}
              aria-controls={transcriptOpen ? transcriptId : undefined}
              onClick={() => {
                setTranscriptOpen((open) => !open);
              }}
            >
              <ScrollText aria-hidden="true" />
            </button>
            <Button className={styles.skip} onClick={toPractice} disabled={completeStep.isPending}>
              {t('player.skipToPractice')}
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
