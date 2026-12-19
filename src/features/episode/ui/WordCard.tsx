import { Bookmark, BookmarkCheck, ChevronRight, Layers, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { PlayLine } from '@/shared/media/PlayLine';
import type { Term } from '../api/schemas';
import styles from './WordCard.module.css';

interface WordCardProps {
  term: Term;
  lang: string;
  saved: boolean;
  onToggleSaved: () => void;
  onClose: () => void;
}

/**
 * A word's meaning and example, opened from a subtitle. A non-modal dialog: focus moves in when
 * it opens, Escape closes it, and the opener gets focus back (handled by the parent).
 */
export function WordCard({ term, lang, saved, onToggleSaved, onClose }: WordCardProps) {
  const { t } = useTranslation('episode');
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, [term.id]);

  useEffect(() => {
    const card = ref.current;
    if (!card) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onClose();
    };
    card.addEventListener('keydown', onKeyDown);
    return () => {
      card.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return (
    <section
      ref={ref}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={styles.card}
    >
      <header className={styles.header}>
        <PlayLine
          className={styles.listen}
          text={term.term}
          lang={lang}
          audioUrl={null}
          label={t('word.listen', { term: term.term })}
        />
        <h2 id={titleId} className={styles.term} lang={lang}>
          {term.term}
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
      <p className={styles.meaning}>
        ({term.partOfSpeech}) {term.meaning}
      </p>
      <blockquote className={styles.example}>
        <p lang={lang}>{term.example.text}</p>
        <p className={styles.translation}>{term.example.translation}</p>
      </blockquote>
      <ul className={styles.actions}>
        <li>
          <button
            type="button"
            className={styles.action}
            aria-pressed={saved}
            onClick={onToggleSaved}
          >
            {saved ? <BookmarkCheck aria-hidden="true" /> : <Bookmark aria-hidden="true" />}
            <span>{saved ? t('word.saved') : t('word.save')}</span>
          </button>
        </li>
        <li>
          <Link className={styles.action} to={paths.vocabulary(term.id)}>
            <Layers aria-hidden="true" />
            <span>{t('word.more')}</span>
            <ChevronRight className={styles.chevron} aria-hidden="true" />
          </Link>
        </li>
      </ul>
    </section>
  );
}
