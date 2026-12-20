import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  ChartNoAxesColumn,
  CircleCheck,
  Heart,
  Mountain,
  Sparkles,
  Users,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { Button } from '@/shared/ui/Button';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { decisionQueryOptions, episodeQueryOptions, useChooseOption } from '../api/queries';
import type { DecisionOption } from '../api/schemas';
import styles from './DecisionPage.module.css';
import { EpisodeHeader } from './EpisodeHeader';
import { JourneyNav } from './JourneyNav';
import { SpeechBubble } from './SpeechBubble';

const OPTION_ICONS: Record<DecisionOption['icon'], ReactNode> = {
  mountain: <Mountain />,
  city: <Building2 />,
  people: <Users />,
  heart: <Heart />,
};
const OUTCOME_ICONS = [<Users key="0" />, <ChartNoAxesColumn key="1" />, <Sparkles key="2" />];

/** The story branches: the learner decides what their character does next. */
export function DecisionPage() {
  const { t } = useTranslation('episode');
  const { showId = '', episodeId = '' } = useParams();
  const navigate = useNavigate();
  const { data: episode } = useSuspenseQuery(episodeQueryOptions(showId, episodeId));
  const { data: decision } = useSuspenseQuery(decisionQueryOptions(showId, episodeId));
  const choose = useChooseOption(showId, episodeId);
  const [selectedId, setSelectedId] = useState(
    decision.chosenOptionId ?? decision.options[0]?.id ?? '',
  );
  const selected = decision.options.find((option) => option.id === selectedId);
  const lang = episode.contentLanguage;

  return (
    <div className={styles.page}>
      <Backdrop src={decision.sceneImageUrl} />
      <EpisodeHeader
        episode={episode}
        subtitle={t('decide.subtitle')}
        nav={
          <JourneyNav
            showId={showId}
            episodeId={episodeId}
            current="decide"
            completed={episode.completedSteps}
          />
        }
      />

      <main id="main" className={styles.main}>
        <h1 className="visually-hidden">{t('decide.subtitle')}</h1>
        <SpeechBubble
          className={styles.bubble}
          speaker={decision.speaker}
          line={decision.line}
          lang={lang}
        />

        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            if (!selected) return;
            choose.mutate(selected.id, {
              onSuccess: () => void navigate(paths.episode(showId, episodeId, 'recap')),
            });
          }}
        >
          <fieldset className={styles.panel} aria-describedby="decision-context">
            <legend className={styles.title}>{decision.title}</legend>
            <p id="decision-context" className={styles.context}>
              {decision.context}
            </p>
            <p className={styles.question}>{decision.question}</p>
            <div className={styles.options}>
              {decision.options.map((option) => (
                <label key={option.id} className={styles.option}>
                  <input
                    type="radio"
                    name="option"
                    value={option.id}
                    className={styles.radio}
                    checked={option.id === selectedId}
                    onChange={() => {
                      setSelectedId(option.id);
                    }}
                  />
                  <span className={styles.optionIcon} aria-hidden="true">
                    {OPTION_ICONS[option.icon]}
                  </span>
                  <span className={styles.optionText}>
                    <strong>{option.title}</strong> <em>{option.description}</em>
                  </span>
                  <CircleCheck className={styles.check} aria-hidden="true" />
                </label>
              ))}
            </div>
          </fieldset>

          {selected && (
            <section
              className={styles.outcome}
              aria-labelledby="decision-outcome"
              aria-live="polite"
            >
              <img className={styles.outcomeImage} src={selected.imageUrl} alt="" />
              <div className={styles.outcomeBody}>
                <h2 id="decision-outcome" className={styles.outcomeTitle}>
                  {selected.outcomeTitle}
                </h2>
                <ul className={styles.outcomes}>
                  {selected.outcomes.map((outcome, index) => (
                    <li key={outcome}>
                      <span className={styles.outcomeIcon} aria-hidden="true">
                        {OUTCOME_ICONS[index % OUTCOME_ICONS.length]}
                      </span>
                      {outcome}
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                trailingIcon={<ArrowRight aria-hidden="true" />}
                disabled={choose.isPending}
              >
                {t('decide.confirm')}
              </Button>
            </section>
          )}
          {choose.isError && (
            <ErrorNotice className={styles.alert} error={choose.error} fallback={t('error')} />
          )}
        </form>
      </main>
    </div>
  );
}
