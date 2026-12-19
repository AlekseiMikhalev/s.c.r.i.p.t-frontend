import type { Cue } from '../api/schemas';
import type { SubtitleMode } from '../model/playback';
import styles from './Subtitles.module.css';

interface SubtitlesProps {
  cue: Cue | undefined;
  mode: SubtitleMode;
  lang: string;
  /** Term currently open in the word card, highlighted. */
  activeTermId: string | null;
  onTerm: (termId: string, opener: HTMLButtonElement) => void;
}

/**
 * The current subtitle. Vocabulary words are buttons that open their meaning; the text is built
 * from structured tokens, never from HTML (docs/security.md).
 */
export function Subtitles({ cue, mode, lang, activeTermId, onTerm }: SubtitlesProps) {
  if (!cue || mode === 'off') return null;
  return (
    <div className={styles.subtitles}>
      <p className={styles.original} lang={lang}>
        {cue.tokens.map((token, index) =>
          token.termId ? (
            <button
              // Tokens never reorder within a cue, so the index is a stable key.
              key={index}
              type="button"
              className={styles.term}
              aria-pressed={token.termId === activeTermId}
              onClick={(event) => {
                if (token.termId) onTerm(token.termId, event.currentTarget);
              }}
            >
              {token.text}
            </button>
          ) : (
            <span key={index}>{token.text}</span>
          ),
        )}
      </p>
      {mode === 'both' && cue.translation && (
        <p className={styles.translation}>{cue.translation}</p>
      )}
    </div>
  );
}
