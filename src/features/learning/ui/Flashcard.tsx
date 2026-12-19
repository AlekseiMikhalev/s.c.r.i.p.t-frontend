import type { ReactNode } from 'react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { PlayLine } from '@/shared/media/PlayLine';
import type { Word } from '../api/schemas';
import styles from './Flashcard.module.css';

interface FlashcardProps {
  word: Word;
  /** Language of the word and its example. */
  lang: string;
  /** Whether the meaning and example are shown. */
  revealed: boolean;
  /** Move focus to the answer when it appears (after "Show answer"). */
  focusAnswer?: boolean;
  /** Extra actions under the answer, e.g. saving the word. */
  actions?: ReactNode;
}

/** One word: picture, the word with its pronunciation, then meaning and an example in context. */
export function Flashcard({ word, lang, revealed, focusAnswer = false, actions }: FlashcardProps) {
  const { t } = useTranslation('learning');
  const titleId = useId();
  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <div className={styles.media}>
        {word.imageUrl && <img src={word.imageUrl} alt="" className={styles.image} />}
        <PlayLine
          className={styles.listen}
          text={word.term}
          lang={lang}
          audioUrl={word.audioUrl}
          label={t('card.listen', { term: word.term })}
        />
      </div>
      <h2 id={titleId} className={styles.term} lang={lang}>
        {word.term}
      </h2>
      {revealed && (
        <div
          className={styles.answer}
          tabIndex={-1}
          ref={(node) => {
            if (focusAnswer) node?.focus();
          }}
        >
          <p className={styles.meaning}>
            ({word.partOfSpeech}) {word.meaning}
          </p>
          <div className={styles.example}>
            <PlayLine
              className={styles.listenExample}
              text={word.example.text}
              lang={lang}
              audioUrl={null}
              label={t('card.listenExample')}
            />
            <blockquote className={styles.quote}>
              <p lang={lang}>{word.example.text}</p>
              <p className={styles.translation}>{word.example.translation}</p>
            </blockquote>
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      )}
    </article>
  );
}
