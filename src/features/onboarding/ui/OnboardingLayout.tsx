import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { BrandLink } from '@/shared/ui/BrandLink';
import { Button } from '@/shared/ui/Button';
import { onboardingOptionsQueryOptions, useCompleteOnboarding } from '../api/queries';
import { stepFromPath } from '../model/steps';
import styles from './OnboardingLayout.module.css';
import { Stepper } from './Stepper';

/** Frame of the setup flow: brand, step progress and the way out ("Skip setup"). */
export function OnboardingLayout() {
  const { t } = useTranslation('onboarding');
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data: options } = useSuspenseQuery(onboardingOptionsQueryOptions());
  const complete = useCompleteOnboarding();
  const step = stepFromPath(pathname);

  const skip = () => {
    if (step === 'voice') {
      void navigate(paths.onboarding('preferences'));
      return;
    }
    // The backend fills in defaults for anything not answered yet.
    complete.mutate(undefined, {
      onSuccess: () => void navigate(paths.home(), { replace: true }),
    });
  };

  return (
    <div className={styles.page}>
      <Backdrop src={options.backdropUrl} />
      <header className={styles.header}>
        <BrandLink to={paths.home()} compact className={styles.brand} />
        <Stepper current={step} />
        <Button className={styles.skip} onClick={skip} disabled={complete.isPending}>
          {step === 'voice' ? t('skipForNow') : t('skipSetup')}
        </Button>
      </header>
      {complete.isError && (
        <p className={styles.alert} role="alert">
          {t('error')}
        </p>
      )}
      <main id="main" className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
