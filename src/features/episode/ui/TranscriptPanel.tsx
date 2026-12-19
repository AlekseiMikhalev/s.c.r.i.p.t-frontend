import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Cue } from '../api/schemas';
import { formatClock } from '../model/playback';
import styles from './TranscriptPanel.module.css';

interface TranscriptPanelProps {
  id: string;
  cues: readonly Cue[];
  lang: string;
  currentCueId: string | undefined;
  onSeek: (seconds: number) => void;
  onClose: () => void;
}

/** Every line of the episode, readable at any pace; selecting a line jumps there. */
export function TranscriptPanel({
  id,
  cues,
  lang,
  currentCueId,
  onSeek,
  onClose,
}: TranscriptPanelProps) {
  const { t } = useTranslation('episode');
  return (
    <section id={id} className={styles.panel} aria-labelledby={`${id}-title`}>
      <header className={styles.header}>
        <h2 id={`${id}-title`} className={styles.title}>
          {t('player.transcriptTitle')}
        </h2>
        <button
          type="button"
          className={styles.close}
          aria-label={t('word.close')}
          onClick={onClose}
        >
          <X aria-hidden="true" />
        </button>
      </header>
      <ol className={styles.list}>
        {cues.map((cue) => (
          <li key={cue.id}>
            <button
              type="button"
              className={styles.line}
              aria-current={cue.id === currentCueId ? 'true' : undefined}
              onClick={() => {
                onSeek(cue.startSeconds);
              }}
            >
              <time className={styles.time}>{formatClock(cue.startSeconds)}</time>{' '}
              <span>
                <strong>{cue.speaker}</strong>{' '}
                <span lang={lang}>{cue.tokens.map((token) => token.text).join('')}</span>
                <span className={styles.translation}>{cue.translation}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
