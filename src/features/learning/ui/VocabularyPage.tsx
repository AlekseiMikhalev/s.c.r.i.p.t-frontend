import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { Backdrop } from '@/shared/ui/Backdrop';
import { vocabularyQueryOptions } from '../api/queries';
import { parseWordList, wordsIn } from '../model/vocabulary';
import { CollectionNav } from './CollectionNav';
import { LearningHeader } from './LearningHeader';
import { ReviewSession } from './ReviewSession';
import { ReviewSidebar } from './ReviewSidebar';
import { WordBrowser } from './WordBrowser';
import styles from './VocabularyPage.module.css';

/** Vocabulary review (spaced-repetition flashcards) and the learner's word collections. */
export function VocabularyPage() {
  const { t } = useTranslation('learning');
  const { data: vocabulary } = useSuspenseQuery(vocabularyQueryOptions());
  const [params] = useSearchParams();
  const termId = params.get('term');
  const list = parseWordList(params.get('list'), termId !== null);
  const words = wordsIn(vocabulary, list);
  const lang = vocabulary.contentLanguage;

  return (
    <div className={styles.page}>
      {vocabulary.backdropUrl && <Backdrop src={vocabulary.backdropUrl} mode="blur" />}
      <LearningHeader contentLanguage={lang} title={t('vocabulary.title')} />
      <div className={styles.layout}>
        <CollectionNav vocabulary={vocabulary} current={list} />
        <section
          className={styles.center}
          aria-label={list.kind === 'review' ? t('review.region') : t('browse.region')}
        >
          {list.kind === 'review' ? (
            <ReviewSession queue={words} words={vocabulary.words} lang={lang} />
          ) : (
            <WordBrowser words={words} list={list} selectedId={termId} lang={lang} />
          )}
        </section>
        <ReviewSidebar vocabulary={vocabulary} />
      </div>
    </div>
  );
}
