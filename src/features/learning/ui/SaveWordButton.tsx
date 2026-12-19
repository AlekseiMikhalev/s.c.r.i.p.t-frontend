import { Bookmark, BookmarkCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Word } from '../api/schemas';
import { useToggleSavedWord } from '../api/queries';
import styles from './SaveWordButton.module.css';

/** Adds a word to, or removes it from, the learner's saved words. */
export function SaveWordButton({ word }: { word: Word }) {
  const { t } = useTranslation('learning');
  const toggle = useToggleSavedWord();
  return (
    <button
      type="button"
      className={styles.button}
      aria-pressed={word.saved}
      onClick={() => {
        toggle.mutate({ wordId: word.id, saved: !word.saved });
      }}
    >
      {word.saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
      {word.saved ? t('card.saved') : t('card.save')}
    </button>
  );
}
