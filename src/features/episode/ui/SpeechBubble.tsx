import { AudioLines, Check, Mic } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { PlayLine } from '@/shared/media/PlayLine';
import type { Line } from '../api/schemas';
import styles from './SpeechBubble.module.css';

interface SpeechBubbleProps {
  speaker: string;
  line: Pick<Line, 'text' | 'translation'> & { audioUrl?: string | null };
  lang: string;
  /** `character` speaks to the learner (cream bubble); `you` is the learner's answer. */
  variant?: 'character' | 'you';
  /** Shows a tick, e.g. on an accepted answer. */
  accepted?: boolean;
  className?: string;
}

/** One line of dialogue with its translation; character lines can be played aloud. */
export function SpeechBubble({
  speaker,
  line,
  lang,
  variant = 'character',
  accepted = false,
  className,
}: SpeechBubbleProps) {
  const { t } = useTranslation('episode');
  return (
    <figure className={`${styles.bubble} ${styles[variant]} ${className ?? ''}`}>
      <figcaption className={styles.speaker}>{speaker}</figcaption>
      <div className={styles.body}>
        {variant === 'character' ? (
          <div className={styles.audio}>
            <PlayLine
              text={line.text}
              lang={lang}
              audioUrl={line.audioUrl ?? null}
              label={t('practice.play', { name: speaker })}
            />
            <AudioLines aria-hidden="true" />
          </div>
        ) : (
          <Mic className={styles.mic} aria-hidden="true" />
        )}
        <blockquote className={styles.quote}>
          <p className={styles.text} lang={lang}>
            {line.text}
          </p>
          {line.translation && <p className={styles.translation}>{line.translation}</p>}
        </blockquote>
        {accepted && (
          <span className={styles.tick} aria-hidden="true">
            <Check />
          </span>
        )}
      </div>
    </figure>
  );
}
