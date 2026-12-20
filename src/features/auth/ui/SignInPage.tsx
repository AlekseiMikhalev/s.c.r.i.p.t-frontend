import { useSuspenseQuery } from '@tanstack/react-query';
import { ChartNoAxesColumn, Clapperboard, Globe, Mic } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { LocaleSwitcher } from '@/shared/i18n/LocaleSwitcher';
import { languageName } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { safeRedirect } from '@/shared/lib/safeRedirect';
import { Backdrop } from '@/shared/ui/Backdrop';
import { BrandLink } from '@/shared/ui/BrandLink';
import { FeatureList } from '@/shared/ui/FeatureList';
import { landingQueryOptions } from '../api/queries';
import type { SessionUser } from '../api/schemas';
import { authHref, parseAuthMode } from '../model/authMode';
import { NewPasswordForm } from './NewPasswordForm';
import { OAuthButtons } from './OAuthButtons';
import { ResetForm } from './ResetForm';
import { SignInForm } from './SignInForm';
import styles from './SignInPage.module.css';
import { SignUpForm } from './SignUpForm';

/** `/signin`: log in, create an account (`?mode=signup`) or reset a password (`?mode=reset`). */
export function SignInPage() {
  const { t, i18n } = useTranslation('auth');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: landing } = useSuspenseQuery(landingQueryOptions());

  const mode = parseAuthMode(searchParams.get('mode'));
  const next = searchParams.get('next');
  /** One-time token from the emailed reset link: the learner now chooses a new password. */
  const resetToken = mode === 'reset' ? searchParams.get('token') : null;
  /** The backend sends the browser here when Google or Apple sign-in fails or is cancelled. */
  const oauthFailed = searchParams.get('error') === 'oauth';
  const locale = i18n.resolvedLanguage ?? 'en';
  const language = languageName(landing.targetLanguage, locale, { inSentence: true });

  const enter = (user: SessionUser) => {
    const fallback = user.onboardingCompleted ? paths.home() : paths.onboarding('profile');
    // New accounts always set up their learning profile first; the guard would send them anyway.
    const target = user.onboardingCompleted ? safeRedirect(next, fallback) : fallback;
    void navigate(target, { replace: true });
  };

  const asideKey = mode === 'signup' ? 'signUp' : mode === 'reset' ? 'reset' : 'signIn';

  return (
    <div className={styles.page}>
      <Backdrop src={landing.heroImageUrl} />
      <header className={styles.header}>
        <BrandLink to={paths.welcome()} />
        <div className={styles.locale}>
          <Globe aria-hidden="true" />
          <LocaleSwitcher className={styles.localeSelect} />
        </div>
      </header>

      <main id="main" className={styles.main}>
        <div className={styles.aside}>
          <p className={styles.asideTitle}>{t(`aside.${asideKey}.title`)}</p>
          <p className={styles.asideSubtitle}>{t(`aside.${asideKey}.subtitle`, { language })}</p>
          <div className={styles.features}>
            <FeatureList
              variant="list"
              label={t('aside.features')}
              items={[
                {
                  id: 'stories',
                  icon: <Clapperboard />,
                  title: t('aside.feature.stories.title'),
                  body: t('aside.feature.stories.body'),
                },
                {
                  id: 'speak',
                  icon: <Mic />,
                  title: t('aside.feature.speak.title', { language }),
                  body: t('aside.feature.speak.body'),
                },
                {
                  id: 'progress',
                  icon: <ChartNoAxesColumn />,
                  title: t('aside.feature.progress.title'),
                  body: t('aside.feature.progress.body'),
                },
              ]}
            />
          </div>
        </div>

        <section className={styles.card} aria-labelledby="auth-title">
          {oauthFailed && (
            <p className={styles.notice} role="alert">
              {t('errors.oauthFailed')}
            </p>
          )}
          {mode === 'signin' && (
            <>
              <h1 id="auth-title" className={styles.title}>
                {t('signIn.title')}
              </h1>
              <SignInForm onSignedIn={enter} resetHref={authHref('reset', next)} />
              <OAuthButtons next={safeRedirect(next, paths.home())} />
              <p className={styles.switch}>
                {t('signIn.newHere')}{' '}
                <Link to={authHref('signup', next)}>{t('signIn.createAccount')}</Link>
              </p>
            </>
          )}
          {mode === 'signup' && (
            <>
              <h1 id="auth-title" className={styles.title}>
                {t('signUp.title')}
              </h1>
              <SignUpForm onSignedUp={enter} />
              <OAuthButtons next={paths.onboarding('profile')} />
              <p className={styles.switch}>
                {t('signUp.haveAccount')}{' '}
                <Link to={authHref('signin', next)}>{t('signUp.logIn')}</Link>
              </p>
            </>
          )}
          {mode === 'reset' && (
            <>
              <h1 id="auth-title" className={styles.title}>
                {t(resetToken ? 'newPassword.title' : 'reset.title')}
              </h1>
              {resetToken ? <NewPasswordForm token={resetToken} /> : <ResetForm />}
              <p className={styles.switch}>
                <Link to={authHref('signin', next)}>{t('reset.back')}</Link>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
