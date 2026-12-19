import { useSuspenseQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChartNoAxesColumn,
  Clapperboard,
  Languages,
  Layers,
  Mic,
  Play,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { languageName } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { BrandLink } from '@/shared/ui/BrandLink';
import { ButtonLink } from '@/shared/ui/Button';
import { FeatureList } from '@/shared/ui/FeatureList';
import { landingQueryOptions } from '../api/queries';
import { authHref } from '../model/authMode';
import styles from './WelcomePage.module.css';

/** `/`: the signed-out landing page. Signed-in learners are sent to Home by the route guard. */
export function WelcomePage() {
  const { t, i18n } = useTranslation('auth');
  const { data: landing } = useSuspenseQuery(landingQueryOptions());
  const locale = i18n.resolvedLanguage ?? 'en';
  const language = languageName(landing.targetLanguage, locale, { inSentence: true });
  const signUp = authHref('signup', null);

  return (
    <div className={styles.page}>
      <Backdrop src={landing.heroImageUrl} />
      <header className={styles.header}>
        <BrandLink to={paths.welcome()} />
        <div className={styles.actions}>
          <ButtonLink to={paths.signIn()}>{t('welcome.logIn')}</ButtonLink>
          <ButtonLink to={signUp} variant="primary">
            {t('welcome.getStarted')}
          </ButtonLink>
        </div>
      </header>

      <main id="main" className={styles.main}>
        <section className={styles.hero} aria-labelledby="welcome-title">
          <p className={styles.chip}>
            <Languages size={20} aria-hidden="true" />
            {t('welcome.learnChip', { language: languageName(landing.targetLanguage, locale) })}
          </p>
          <h1 id="welcome-title" className={styles.title}>
            {t('welcome.title', { language })}
          </h1>
          <p className={styles.subtitle}>{t('welcome.subtitle', { language })}</p>
          <div className={styles.ctas}>
            <ButtonLink
              to={signUp}
              variant="primary"
              size="lg"
              trailingIcon={<ArrowRight aria-hidden="true" />}
            >
              {t('welcome.getStarted')}
            </ButtonLink>
            {landing.demoVideoUrl && (
              <ButtonLink
                to={landing.demoVideoUrl}
                reloadDocument
                size="lg"
                icon={<Play aria-hidden="true" />}
              >
                {t('welcome.watchDemo')}
              </ButtonLink>
            )}
          </div>
        </section>

        <FeatureList
          label={t('welcome.features')}
          items={[
            {
              id: 'stories',
              icon: <Clapperboard />,
              title: t('welcome.feature.stories.title'),
              body: t('welcome.feature.stories.body'),
            },
            {
              id: 'speak',
              icon: <Mic />,
              title: t('welcome.feature.speak.title'),
              body: t('welcome.feature.speak.body'),
            },
            {
              id: 'context',
              icon: <Layers />,
              title: t('welcome.feature.context.title'),
              body: t('welcome.feature.context.body'),
            },
            {
              id: 'confidence',
              icon: <ChartNoAxesColumn />,
              title: t('welcome.feature.confidence.title'),
              body: t('welcome.feature.confidence.body', { language }),
            },
          ]}
        />
      </main>
    </div>
  );
}
