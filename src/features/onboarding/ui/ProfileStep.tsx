import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpenText,
  ChartNoAxesColumn,
  ChevronDown,
  Info,
  Languages,
  MessageCircle,
  Plane,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import { type SubmitEvent, type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { languageName } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { Button } from '@/shared/ui/Button';
import {
  learningProfileQueryOptions,
  onboardingOptionsQueryOptions,
  useUpdateLearningProfile,
} from '../api/queries';
import {
  LEARNING_GOALS,
  type LearningGoal,
  learningGoalSchema,
  STARTING_LEVELS,
  startingLevelSchema,
} from '../api/schemas';
import { ChoiceGroup } from './ChoiceGroup';
import styles from './OnboardingForms.module.css';
import { StepFrame } from './StepFrame';

const GOAL_ICONS: Record<LearningGoal, ReactNode> = {
  speak: <MessageCircle />,
  understand: <BookOpenText />,
  travel: <Plane />,
};

/** Step 1: target language, self-assessed level and main goal. */
export function ProfileStep() {
  const { t, i18n } = useTranslation('onboarding');
  const { t: tc } = useTranslation();
  const navigate = useNavigate();
  const { data: profile } = useSuspenseQuery(learningProfileQueryOptions());
  const { data: options } = useSuspenseQuery(onboardingOptionsQueryOptions());
  const update = useUpdateLearningProfile();
  const [targetLanguage, setTargetLanguage] = useState(profile.targetLanguage);
  const [showLevelHint, setShowLevelHint] = useState(false);
  const languageId = useId();

  const locale = i18n.resolvedLanguage ?? 'en';
  const language = languageName(targetLanguage, locale, { inSentence: true });

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const level = startingLevelSchema.safeParse(form.get('level'));
    const goal = learningGoalSchema.safeParse(form.get('goal'));
    update.mutate(
      {
        targetLanguage,
        level: level.success ? level.data : null,
        goal: goal.success ? goal.data : null,
      },
      { onSuccess: () => void navigate(paths.onboarding('voice')) },
    );
  };

  return (
    <StepFrame
      title={t('profile.title')}
      lead={t('profile.lead', { language })}
      promisesLabel={t('profile.promises')}
      promises={[
        { id: 'level', icon: <Target />, title: t('profile.promise.level') },
        { id: 'interests', icon: <SlidersHorizontal />, title: t('profile.promise.interests') },
        { id: 'adaptive', icon: <ChartNoAxesColumn />, title: t('profile.promise.adaptive') },
      ]}
    >
      <form className={styles.form} onSubmit={submit}>
        <div className={styles.field}>
          <label className={styles.question} htmlFor={languageId}>
            {t('profile.languageQuestion')}
          </label>
          <div className={styles.select}>
            <Languages className={styles.selectIcon} aria-hidden="true" />
            <select
              id={languageId}
              name="targetLanguage"
              value={targetLanguage}
              onChange={(event) => {
                setTargetLanguage(event.target.value);
              }}
            >
              {options.languages.map(({ tag }) => (
                <option key={tag} value={tag}>
                  {languageName(tag, locale)}
                </option>
              ))}
            </select>
            <ChevronDown className={styles.chevron} aria-hidden="true" />
          </div>
        </div>

        <ChoiceGroup
          name="level"
          legend={t('profile.levelQuestion', { language })}
          legendExtra={
            <button
              type="button"
              className={styles.infoButton}
              aria-label={t('profile.levelHelp')}
              aria-expanded={showLevelHint}
              onClick={() => {
                setShowLevelHint((value) => !value);
              }}
            >
              <Info aria-hidden="true" />
            </button>
          }
          hint={showLevelHint ? t('profile.levelHint') : undefined}
          defaultValue={[profile.level ?? 'A1']}
          choices={STARTING_LEVELS.map((level) => ({
            value: level,
            label: level === 'B2' ? 'B2+' : level,
            detail: tc(`levels.${level}`),
          }))}
        />

        <ChoiceGroup
          name="goal"
          size="large"
          legend={t('profile.goalQuestion')}
          defaultValue={[profile.goal ?? 'speak']}
          choices={LEARNING_GOALS.map((goal) => ({
            value: goal,
            label: t(`profile.goal.${goal}`, { language }),
            icon: GOAL_ICONS[goal],
          }))}
        />

        {update.isError && (
          <p className={styles.alert} role="alert">
            {t('error')}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className={styles.submit}
          trailingIcon={<ArrowRight aria-hidden="true" />}
          disabled={update.isPending}
        >
          {update.isPending ? t('saving') : t('continue')}
        </Button>
      </form>
    </StepFrame>
  );
}
