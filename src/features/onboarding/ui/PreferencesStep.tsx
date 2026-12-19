import { useSuspenseQuery } from '@tanstack/react-query';
import { CalendarCheck, Check, Heart } from 'lucide-react';
import type { SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { Button } from '@/shared/ui/Button';
import {
  learningProfileQueryOptions,
  onboardingOptionsQueryOptions,
  useCompleteOnboarding,
  useUpdateLearningProfile,
} from '../api/queries';
import { DAILY_MINUTES } from '../api/schemas';
import { ChoiceGroup } from './ChoiceGroup';
import styles from './OnboardingForms.module.css';
import { StepFrame } from './StepFrame';

const DEFAULT_DAILY_MINUTES = 10;

/** Step 3: interests (for recommendations) and a daily time goal, then into the app. */
export function PreferencesStep() {
  const { t } = useTranslation('onboarding');
  const { t: tc } = useTranslation();
  const navigate = useNavigate();
  const { data: profile } = useSuspenseQuery(learningProfileQueryOptions());
  const { data: options } = useSuspenseQuery(onboardingOptionsQueryOptions());
  const update = useUpdateLearningProfile();
  const complete = useCompleteOnboarding();
  const pending = update.isPending || complete.isPending;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const interests = form.getAll('interests').map(String);
    const minutes = Number(form.get('dailyMinutes'));
    update.mutate(
      {
        interests,
        dailyMinutes: Number.isInteger(minutes) && minutes > 0 ? minutes : null,
      },
      {
        onSuccess: () => {
          complete.mutate(undefined, {
            onSuccess: () => void navigate(paths.home(), { replace: true }),
          });
        },
      },
    );
  };

  return (
    <StepFrame
      title={t('preferences.title')}
      lead={t('preferences.lead')}
      promisesLabel={t('preferences.promises')}
      promises={[
        { id: 'stories', icon: <Heart />, title: t('preferences.promise.stories') },
        { id: 'habit', icon: <CalendarCheck />, title: t('preferences.promise.habit') },
      ]}
    >
      <form className={styles.form} onSubmit={submit}>
        <ChoiceGroup
          name="interests"
          type="multiple"
          legend={t('preferences.interestsQuestion')}
          hint={t('preferences.interestsHint')}
          defaultValue={profile.interests}
          choices={options.interests.map((interest) => ({
            value: interest.id,
            label: interest.label,
          }))}
        />
        <ChoiceGroup
          name="dailyMinutes"
          legend={t('preferences.minutesQuestion')}
          defaultValue={[String(profile.dailyMinutes ?? DEFAULT_DAILY_MINUTES)]}
          choices={DAILY_MINUTES.map((minutes) => ({
            value: String(minutes),
            label: tc('units.minutes', { count: minutes }),
          }))}
        />
        {(update.isError || complete.isError) && (
          <p className={styles.alert} role="alert">
            {t('error')}
          </p>
        )}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className={styles.submit}
          trailingIcon={<Check aria-hidden="true" />}
          disabled={pending}
        >
          {pending ? t('saving') : t('preferences.finish')}
        </Button>
      </form>
    </StepFrame>
  );
}
