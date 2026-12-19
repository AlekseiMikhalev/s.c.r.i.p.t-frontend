import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Word } from '../api/schemas';
import { formatInDays, type WordList, wordListParam } from '../model/vocabulary';
import { Flashcard } from './Flashcard';
import { SaveWordButton } from './SaveWordButton';
import styles from './WordBrowser.module.css';

interface WordBrowserProps {
  words: readonly Word[];
  list: WordList;
  /** The word from `?term=`; the first word when absent or not in the list. */
  selectedId: string | null;
  lang: string;
}

/** A collection of words: the selected word's card, then every word in the collection. */
export function WordBrowser({ words, list, selectedId, lang }: WordBrowserProps) {
  const { t, i18n } = useTranslation('learning');
  const selected = words.find((word) => word.id === selectedId) ?? words[0];

  if (!selected) {
    return (
      <p className={styles.empty}>
        {list.kind === 'saved' ? t('browse.emptySaved') : t('browse.empty')}
      </p>
    );
  }

  return (
    <div className={styles.browser}>
      <Flashcard
        word={selected}
        lang={lang}
        revealed
        actions={<SaveWordButton word={selected} />}
      />
      <ul className={styles.list} aria-label={t('browse.region')}>
        {words.map((word) => (
          <li key={word.id}>
            <Link
              className={styles.word}
              to={{
                search: `?${new URLSearchParams({ list: wordListParam(list), term: word.id }).toString()}`,
              }}
              preventScrollReset
              aria-current={word.id === selected.id ? 'true' : undefined}
            >
              <span className={styles.term} lang={lang}>
                {word.term}
              </span>{' '}
              <span className={styles.meaning}>{word.meaning}</span>{' '}
              <span className={styles.due}>
                {word.dueInDays === 0
                  ? t('browse.dueToday')
                  : t('browse.due', { when: formatInDays(word.dueInDays, i18n.language) })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
