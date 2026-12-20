import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  AudioLines,
  Keyboard,
  LockKeyhole,
  Mic,
  SlidersHorizontal,
  Square,
} from 'lucide-react';
import { type SubmitEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { languageName } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { useMicrophone } from '@/shared/media/useMicrophone';
import { Button, ButtonLink } from '@/shared/ui/Button';
import {
  useFinishVoiceAssessment,
  useSubmitVoiceAnswer,
  voiceAssessmentQueryOptions,
} from '../api/queries';
import type { VoiceAnswer } from '../api/schemas';
import { SpeakerLine } from './SpeakerLine';
import { StepFrame } from './StepFrame';
import styles from './VoiceStep.module.css';

/**
 * Step 2: a short spoken conversation with a character that measures the learner's level.
 * Every answer can be typed instead, so the step works without a microphone or permission.
 */
export function VoiceStep() {
  const { t, i18n } = useTranslation('onboarding');
  const { t: tc } = useTranslation();
  const { data: assessment } = useSuspenseQuery(voiceAssessmentQueryOptions());
  const mic = useMicrophone();
  const answer = useSubmitVoiceAnswer();
  const finish = useFinishVoiceAssessment();
  /** `null` until the learner starts; then the prompt being answered. */
  const [index, setIndex] = useState<number | null>(null);
  const [typingChosen, setTypingChosen] = useState(false);
  const [typedError, setTypedError] = useState(false);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const answerId = useId();

  const locale = i18n.resolvedLanguage ?? 'en';
  const language = languageName(assessment.lang, locale, { inSentence: true });
  const { prompts, speaker } = assessment;
  const prompt = prompts[index ?? 0];
  const micUnavailable = ['denied', 'unsupported', 'error'].includes(mic.state.status);
  const typing = typingChosen || micUnavailable;
  const busy = answer.isPending || finish.isPending;

  // Each new question takes focus, so screen reader users hear it and keyboard users stay put.
  useEffect(() => {
    if (index !== null) questionRef.current?.focus();
  }, [index]);

  const send = (value: VoiceAnswer) => {
    answer.mutate(value, {
      onSuccess: () => {
        if (index === null) return;
        if (index + 1 < prompts.length) setIndex(index + 1);
        else finish.mutate();
      },
    });
  };

  const stopAndSend = async () => {
    if (!prompt) return;
    const audio = await mic.stop();
    send({ promptId: prompt.id, audio });
  };

  const sendTyped = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('answer');
    const text = typeof value === 'string' ? value.trim() : '';
    setTypedError(text === '');
    if (text && prompt) send({ promptId: prompt.id, text });
  };

  const frame = (content: ReactNode) => (
    <StepFrame
      title={t('voice.title')}
      lead={t('voice.lead')}
      promisesLabel={t('voice.promises')}
      promises={[
        { id: 'time', icon: <Mic />, title: t('voice.promise.time') },
        { id: 'adaptive', icon: <SlidersHorizontal />, title: t('voice.promise.adaptive') },
        { id: 'privacy', icon: <LockKeyhole />, title: t('voice.promise.privacy') },
      ]}
    >
      {content}
    </StepFrame>
  );

  if (finish.isSuccess) {
    const { level } = finish.data;
    return frame(
      <div className={styles.result} role="status">
        <h2 className={styles.heading}>{t('voice.resultTitle', { level })}</h2>
        <p className={styles.intro}>
          {t('voice.resultBody', { level, name: tc(`levels.${level}`) })}
        </p>
        <ButtonLink
          to={paths.onboarding('preferences')}
          variant="primary"
          size="lg"
          trailingIcon={<ArrowRight aria-hidden="true" />}
        >
          {t('continue')}
        </ButtonLink>
      </div>,
    );
  }

  if (index === null || !prompt) {
    const greeting = prompts[0];
    return frame(
      <>
        <div className={styles.header}>
          <span className={styles.badge} aria-hidden="true">
            <AudioLines />
          </span>
          <div>
            <h2 className={styles.heading}>{t('voice.heading', { language })}</h2>
            <p className={styles.intro}>{t('voice.intro')}</p>
          </div>
        </div>
        {greeting && (
          <SpeakerLine
            speaker={speaker}
            text={greeting.text}
            lang={assessment.lang}
            audioUrl={greeting.audioUrl}
          />
        )}
        <Button
          variant="primary"
          size="lg"
          className={styles.start}
          icon={<Mic aria-hidden="true" />}
          onClick={() => {
            setIndex(0);
          }}
        >
          {t('voice.start')}
        </Button>
        <p className={styles.note}>
          <Trans
            t={t}
            i18nKey="voice.skipNote"
            components={{ settings: <Link to={paths.profile()} /> }}
          />
        </p>
      </>,
    );
  }

  const micMessage =
    mic.state.status === 'denied'
      ? t('voice.micDenied')
      : mic.state.status === 'unsupported'
        ? t('voice.micUnsupported')
        : mic.state.status === 'error'
          ? t('voice.micError')
          : null;

  return frame(
    <>
      <h2 ref={questionRef} tabIndex={-1} className={styles.progress}>
        {t('voice.progress', { current: index + 1, total: prompts.length })}
      </h2>
      <SpeakerLine
        // Keyed per question so its audio restarts; keys differ from the form's (same parent).
        key={`line-${prompt.id}`}
        speaker={speaker}
        text={prompt.text}
        lang={assessment.lang}
        audioUrl={prompt.audioUrl}
      />

      {micMessage && <p className={styles.notice}>{micMessage}</p>}

      {typing ? (
        <form key={`answer-${prompt.id}`} className={styles.typed} noValidate onSubmit={sendTyped}>
          <label className={styles.label} htmlFor={answerId}>
            {t('voice.answerLabel', { language })}
          </label>
          <textarea
            id={answerId}
            name="answer"
            lang={assessment.lang}
            rows={3}
            maxLength={1000}
            className={styles.textarea}
            aria-invalid={typedError || undefined}
            aria-describedby={typedError ? `${answerId}-error` : undefined}
          />
          {typedError && (
            <p id={`${answerId}-error`} className={styles.fieldError}>
              {t('voice.answerRequired')}
            </p>
          )}
          <div className={styles.actions}>
            <Button type="submit" variant="primary" size="lg" disabled={busy}>
              {t('voice.send')}
            </Button>
            {!micUnavailable && (
              <Button
                icon={<Mic aria-hidden="true" />}
                onClick={() => {
                  setTypingChosen(false);
                }}
              >
                {t('voice.speakInstead')}
              </Button>
            )}
          </div>
        </form>
      ) : (
        <div className={styles.actions}>
          {mic.state.status === 'recording' ? (
            <>
              <p className={styles.recording} role="status">
                <span className={styles.dot} aria-hidden="true" />
                {t('voice.recording')}
              </p>
              <Button
                variant="primary"
                size="lg"
                icon={<Square aria-hidden="true" />}
                onClick={() => void stopAndSend()}
              >
                {t('voice.stop')}
              </Button>
            </>
          ) : (
            <Button
              variant="primary"
              size="lg"
              icon={<Mic aria-hidden="true" />}
              disabled={busy || mic.state.status === 'requesting'}
              onClick={() => void mic.start()}
            >
              {t('voice.record')}
            </Button>
          )}
          <Button
            icon={<Keyboard aria-hidden="true" />}
            disabled={mic.state.status === 'recording'}
            onClick={() => {
              setTypingChosen(true);
            }}
          >
            {t('voice.typeInstead')}
          </Button>
        </div>
      )}

      {busy && (
        <p className={styles.note} role="status">
          {finish.isPending ? t('voice.scoring') : t('voice.sending')}
        </p>
      )}
      {(answer.isError || finish.isError) && (
        <p className={styles.alert} role="alert">
          {t('error')}
        </p>
      )}
    </>,
  );
}
