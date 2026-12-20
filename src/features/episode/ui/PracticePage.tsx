import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  CircleHelp,
  Keyboard,
  MessageCircle,
  Mic,
  RefreshCw,
  Square,
} from 'lucide-react';
import { type SubmitEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { languageName } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { useMicrophone } from '@/shared/media/useMicrophone';
import { Backdrop } from '@/shared/ui/Backdrop';
import { Button } from '@/shared/ui/Button';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import {
  episodeQueryOptions,
  type PracticeAnswer,
  practiceQueryOptions,
  useAnswerTurn,
  useCompleteStep,
} from '../api/queries';
import { EpisodeHeader } from './EpisodeHeader';
import { JourneyNav } from './JourneyNav';
import styles from './PracticePage.module.css';
import { SpeechBubble } from './SpeechBubble';
import { SupportPanel } from './SupportPanel';

/** Interactive practice: answer the characters by voice, by typing or with a suggested reply. */
export function PracticePage() {
  const { t, i18n } = useTranslation('episode');
  const { showId = '', episodeId = '' } = useParams();
  const navigate = useNavigate();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(showId, episodeId));
  const { data: practice } = useSuspenseQuery(practiceQueryOptions(showId, episodeId));
  const answer = useAnswerTurn(showId, episodeId);
  const completeStep = useCompleteStep(showId, episodeId);
  const mic = useMicrophone();
  const [index, setIndex] = useState(0);
  const [typingChosen, setTypingChosen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const supportId = useId();
  const answerId = useId();

  const turn = practice.turns[index] ?? practice.turns[0];
  if (!turn) throw new Error('Practice has no turns');
  const lang = episode.contentLanguage;
  const language = languageName(lang, i18n.resolvedLanguage ?? 'en', { inSentence: true });
  const feedback = answer.data;
  const micUnavailable = ['denied', 'unsupported', 'error'].includes(mic.state.status);
  const typing = typingChosen || micUnavailable;
  const last = index === practice.turns.length - 1;

  const send = (value: { text: string } | { audio: Blob }) => {
    const reply: PracticeAnswer = { turnId: turn.id, ...value };
    answer.mutate(reply);
  };

  const next = () => {
    answer.reset();
    setSupportOpen(false);
    if (!last) {
      setIndex(index + 1);
      return;
    }
    completeStep.mutate('practice', {
      onSuccess: () => void navigate(paths.episode(showId, episodeId, 'decide')),
    });
  };

  const sendTyped = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('reply');
    const text = typeof value === 'string' ? value.trim() : '';
    if (text) send({ text });
  };

  return (
    <div className={styles.page}>
      <Backdrop src={practice.sceneImageUrl} />
      <EpisodeHeader
        episode={episode}
        subtitle={t('practice.subtitle')}
        nav={
          <JourneyNav
            showId={showId}
            episodeId={episodeId}
            current="practice"
            completed={episode.completedSteps}
          />
        }
      />

      <main id="main" className={styles.main}>
        <h1 className="visually-hidden">
          {t('practice.subtitle')}:{' '}
          {t('practice.turn', { current: index + 1, total: practice.turns.length })}
        </h1>

        <div className={styles.dialogue}>
          <SpeechBubble key={turn.id} speaker={turn.speaker} line={turn.line} lang={lang} />
          {feedback && (
            <SpeechBubble
              variant="you"
              speaker={t('practice.you')}
              line={{ text: feedback.transcript, translation: feedback.translation }}
              lang={lang}
              accepted={feedback.verdict === 'great'}
            />
          )}
        </div>

        <aside className={styles.side}>
          {!feedback && (
            <section className={styles.speak} aria-labelledby="your-turn">
              <h2 id="your-turn" className={styles.speakTitle}>
                {t('practice.yourTurn')}
              </h2>
              {!typing &&
                (mic.state.status === 'recording' ? (
                  <>
                    <button
                      type="button"
                      className={`${styles.micButton} ${styles.recording}`}
                      aria-label={t('practice.stop')}
                      onClick={() => {
                        void mic.stop().then((audio) => {
                          send({ audio });
                        });
                      }}
                    >
                      <Square aria-hidden="true" />
                    </button>
                    <p className={styles.speakHint} role="status">
                      {t('practice.recording')}
                    </p>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className={styles.micButton}
                      aria-label={t('practice.record')}
                      disabled={answer.isPending || mic.state.status === 'requesting'}
                      onClick={() => void mic.start()}
                    >
                      <Mic aria-hidden="true" />
                    </button>
                    <p className={styles.speakHint}>{t('practice.tapToSpeak', { language })}</p>
                  </>
                ))}
              {mic.state.status === 'denied' && (
                <p className={styles.notice}>{t('practice.micDenied')}</p>
              )}
              {(mic.state.status === 'unsupported' || mic.state.status === 'error') && (
                <p className={styles.notice}>{t('practice.micUnavailable')}</p>
              )}
              {typing ? (
                <form key={turn.id} className={styles.typed} onSubmit={sendTyped}>
                  <label className={styles.label} htmlFor={answerId}>
                    {t('practice.answerLabel', { language })}
                  </label>
                  <input
                    id={answerId}
                    name="reply"
                    lang={lang}
                    autoComplete="off"
                    maxLength={300}
                    className={styles.input}
                    required
                  />
                  <Button type="submit" variant="primary" disabled={answer.isPending}>
                    {t('practice.send')}
                  </Button>
                </form>
              ) : (
                <Button
                  icon={<Keyboard aria-hidden="true" />}
                  disabled={mic.state.status === 'recording'}
                  onClick={() => {
                    setTypingChosen(true);
                  }}
                >
                  {t('practice.typeInstead')}
                </Button>
              )}
              {answer.isPending && (
                <p className={styles.speakHint} role="status">
                  {t('practice.checking')}
                </p>
              )}
            </section>
          )}

          {supportOpen || feedback ? (
            <SupportPanel
              id={supportId}
              support={turn.support}
              lang={lang}
              onClose={() => {
                setSupportOpen(false);
              }}
            />
          ) : (
            <Button
              icon={<CircleHelp aria-hidden="true" />}
              onClick={() => {
                setSupportOpen(true);
              }}
            >
              {t('practice.support')}
            </Button>
          )}
        </aside>

        {feedback ? (
          <div className={styles.result}>
            <div className={`${styles.feedback} ${styles[feedback.verdict]}`} role="status">
              <span className={styles.feedbackIcon} aria-hidden="true">
                {feedback.verdict === 'great' ? <Check /> : <RefreshCw />}
              </span>
              <div>
                <p className={styles.feedbackTitle}>{feedback.title}</p>
                <p className={styles.feedbackBody}>{feedback.body}</p>
              </div>
            </div>
            <div className={styles.resultActions}>
              <Button
                size="lg"
                icon={<RefreshCw aria-hidden="true" />}
                onClick={() => {
                  answer.reset();
                }}
              >
                {t('practice.tryAgain')}
              </Button>
              <Button
                variant="primary"
                size="lg"
                trailingIcon={<ArrowRight aria-hidden="true" />}
                disabled={completeStep.isPending}
                onClick={next}
              >
                {t('practice.continue')}
              </Button>
            </div>
          </div>
        ) : (
          <div className={styles.suggestionsRow}>
            <ul className={styles.suggestions} aria-label={t('practice.suggestions')}>
              {turn.suggestions.map((suggestion) => (
                <li key={suggestion.text}>
                  <button
                    type="button"
                    className={styles.suggestion}
                    disabled={answer.isPending}
                    onClick={() => {
                      send({ text: suggestion.text });
                    }}
                  >
                    <MessageCircle className={styles.suggestionIcon} aria-hidden="true" />
                    <span>
                      <strong lang={lang}>{suggestion.text}</strong>
                      <em>{suggestion.translation}</em>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <Button
              size="lg"
              trailingIcon={<ArrowRight aria-hidden="true" />}
              disabled={completeStep.isPending}
              onClick={next}
            >
              {t('practice.skip')}
            </Button>
          </div>
        )}
        {(answer.isError || completeStep.isError) && (
          <ErrorNotice
            className={styles.alert}
            error={answer.error ?? completeStep.error}
            fallback={t('error')}
          />
        )}
      </main>
    </div>
  );
}
