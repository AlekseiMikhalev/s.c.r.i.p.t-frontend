import { Bookmark, BookOpen, CircleDashed, Film } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Vocabulary } from '../api/schemas';
import { collections, sameList, type WordList, wordListParam } from '../model/vocabulary';
import styles from './CollectionNav.module.css';

const ICONS: Record<WordList['kind'], ReactNode> = {
  review: <CircleDashed />,
  all: <BookOpen />,
  show: <Film />,
  saved: <Bookmark />,
};

interface CollectionNavProps {
  vocabulary: Vocabulary;
  current: WordList;
}

/** The word collections: today's review, everything, per series, saved. */
export function CollectionNav({ vocabulary, current }: CollectionNavProps) {
  const { t } = useTranslation('learning');
  return (
    <nav className={styles.nav} aria-label={t('vocabulary.collections')}>
      <ul className={styles.list}>
        {collections(vocabulary).map(({ list, count, title }) => (
          <li key={wordListParam(list)}>
            <Link
              className={styles.link}
              to={{ search: `?list=${encodeURIComponent(wordListParam(list))}` }}
              aria-current={sameList(list, current) ? 'page' : undefined}
            >
              <span className={styles.icon} aria-hidden="true">
                {ICONS[list.kind]}
              </span>
              <span className={styles.label}>
                {t(`vocabulary.lists.${list.kind}`)}
                {title && ' '}
                {title && (
                  <span className={styles.show} lang={vocabulary.contentLanguage}>
                    {title}
                  </span>
                )}
              </span>
              <span className={styles.count} aria-hidden="true">
                {count}
              </span>
              <span className="visually-hidden">, {t('vocabulary.count', { count })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
