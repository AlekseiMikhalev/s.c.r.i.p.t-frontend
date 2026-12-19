import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { type OnboardingStep, paths } from '@/shared/lib/paths';
import { ONBOARDING_STEPS } from '../model/steps';
import styles from './Stepper.module.css';

interface StepperProps {
  current: OnboardingStep;
}

/** Setup progress. Finished steps link back so the learner can change their answers. */
export function Stepper({ current }: StepperProps) {
  const { t } = useTranslation('onboarding');
  const currentIndex = ONBOARDING_STEPS.indexOf(current);

  return (
    <nav className={styles.stepper} aria-label={t('steps.label')}>
      <ol className={styles.list}>
        {ONBOARDING_STEPS.map((step, index) => {
          const label = t(`steps.${step}`);
          const done = index < currentIndex;
          const marker = (
            <span className={styles.marker} aria-hidden="true">
              {done ? <Check size={16} /> : index + 1}
            </span>
          );
          return (
            <li key={step}>
              {done ? (
                <Link
                  className={styles.step}
                  to={paths.onboarding(step)}
                  aria-label={t('steps.done', { step: label })}
                >
                  {marker}
                  <span className={styles.label}>{label}</span>
                </Link>
              ) : (
                <span className={styles.step} aria-current={step === current ? 'step' : undefined}>
                  {marker}
                  <span className={styles.label}>{label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
