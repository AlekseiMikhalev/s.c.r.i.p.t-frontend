import { Check, CheckCheck, PartyPopper, Waves, X } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { useReviewWord } from '../api/queries';
import { RATINGS, type Rating, type Word } from '../api/schemas';
import { formatInDays, upcomingReviews, wordListParam } from '../model/vocabulary';
import { Flashcard } from './Flashcard';
import { SaveWordButton } from './SaveWordButton';
import styles from './ReviewSession.module.css';

const ICONS: Record<Rating, ReactNode> = {
  again: <X />,
  hard: <Waves />,
  good: <Check />,
  easy: <CheckCheck />,
};

interface ReviewSessionProps {
  /** Today's queue, in order. */
  queue: readonly Word[];
  /** The whole deck, for "next review" once the queue is empty. */
  words: readonly Word[];
  lang: string;
}

/**
 * Today's flashcard review: recall the word, reveal the answer, rate how well it was remembered.
 * The server reschedules the word and the next one in the queue takes its place.
 */
export function ReviewSession({ queue, words, lang }: ReviewSessionProps) {
  const { t, i18n } = useTranslation('learning');
  const review = useReviewWord();
  const [revealedId, setRevealedId] = useState<string | null>(null);
  /** After rating, focus goes to the next card's "Show answer" instead of being lost. */
  const focusNext = useRef(false);
  const current = queue[0];

  if (!current) {
    const next = upcomingReviews(words, 1)[0];
    return (
      <div className={styles.done}>
        <PartyPopper className={styles.doneIcon} aria-hidden="true" />
        <h2 className={styles.doneTitle}>{t('review.doneTitle')}</h2>
        <p>
          {t('review.doneBody')}
          {next && ` ${t('review.nextReview', { when: formatInDays(next.inDays, i18n.language) })}`}
        </p>
        <ButtonLink to={{ search: `?list=${wordListParam({ kind: 'all' })}` }}>
          {t('review.browse')}
        </ButtonLink>
      </div>
    );
  }

  const revealed = revealedId === current.id;
  const rate = (rating: Rating) => {
    review.mutate(
      { wordId: current.id, rating },
      {
        onSuccess: () => {
          focusNext.current = true;
          setRevealedId(null);
        },
      },
    );
  };
  const interval = (rating: Rating) => {
    const days = current.intervals[rating];
    return days === 0 ? t('review.soon') : formatInDays(days, i18n.language, 'always');
  };

  return (
    <div className={styles.session}>
      <div className={styles.deck}>
        <Flashcard
          word={current}
          lang={lang}
          revealed={revealed}
          focusAnswer
          actions={<SaveWordButton word={current} />}
        />
      </div>

      {revealed ? (
        <div className={styles.ratings} role="group" aria-label={t('review.rate')}>
          {RATINGS.map((rating) => (
            <button
              key={rating}
              type="button"
              className={styles.rating}
              data-rating={rating}
              disabled={review.isPending}
              onClick={() => {
                rate(rating);
              }}
            >
              <span className={styles.ratingIcon} aria-hidden="true">
                {ICONS[rating]}
              </span>
              <span className={styles.ratingLabel}>{t(`review.ratings.${rating}`)}</span>{' '}
              <span className={styles.interval}>({interval(rating)})</span>
            </button>
          ))}
        </div>
      ) : (
        <Button
          variant="primary"
          size="lg"
          className={styles.reveal}
          ref={(node) => {
            if (node && focusNext.current) {
              focusNext.current = false;
              node.focus();
            }
          }}
          onClick={() => {
            setRevealedId(current.id);
          }}
        >
          {t('review.showAnswer')}
        </Button>
      )}

      {review.isError && (
        <ErrorNotice className={styles.error} error={review.error} fallback={t('review.failed')} />
      )}
      <p className="visually-hidden" role="status">
        {t('review.remaining', { count: queue.length })}
      </p>
    </div>
  );
}
