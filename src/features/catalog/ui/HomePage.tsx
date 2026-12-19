import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, Languages, Play } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { formatLevelRange, languageName } from '@/shared/lib/format';
import { paths } from '@/shared/lib/paths';
import { Backdrop } from '@/shared/ui/Backdrop';
import { ButtonLink } from '@/shared/ui/Button';
import { homeQueryOptions } from '../api/queries';
import { ShowCard } from './ShowCard';
import { ContinueCard } from './ContinueCard';
import { Highlights } from './Highlights';
import styles from './HomePage.module.css';

export function HomePage() {
  const { t, i18n } = useTranslation('catalog');
  const { data: home } = useSuspenseQuery(homeQueryOptions());
  const locale = i18n.resolvedLanguage ?? 'en';
  const language = languageName(home.learner.language, locale, { inSentence: true });
  const resume = home.continueWatching;
  const firstShow = home.recommended[0];

  return (
    <div className={styles.page}>
      <Backdrop src={home.heroImageUrl} />

      <section className={styles.hero} aria-labelledby="home-title">
        <p className={styles.chip}>
          <Languages size={20} aria-hidden="true" />
          {t('home.learning', {
            language: languageName(home.learner.language, locale),
            level: formatLevelRange(home.learner.level),
          })}
        </p>
        <h1 id="home-title" className={styles.title}>
          {resume ? t('home.title') : t('home.titleNew')}
        </h1>
        <p className={styles.subtitle}>
          {resume ? t('home.subtitle', { language }) : t('home.subtitleNew', { language })}
        </p>
        {resume ? (
          <ButtonLink
            to={paths.episode(resume.show.id, resume.episode.id, 'watch')}
            variant="primary"
            size="lg"
            icon={<Play aria-hidden="true" />}
            trailingIcon={<ArrowRight aria-hidden="true" />}
          >
            {t('home.continue', { number: resume.episode.number })}
          </ButtonLink>
        ) : (
          firstShow && (
            <ButtonLink
              to={paths.show(firstShow.id)}
              variant="primary"
              size="lg"
              icon={<Play aria-hidden="true" />}
            >
              {t('home.startFirst')}
            </ButtonLink>
          )
        )}
      </section>

      {resume && <ContinueCard resume={resume} />}

      <Highlights />

      <section className={styles.recommended} aria-labelledby="recommended-title">
        <div className={styles.sectionHeader}>
          <h2 id="recommended-title" className={styles.sectionTitle}>
            {t('home.recommended')}
          </h2>
          <Link className={styles.seeAll} to={paths.explore()}>
            {t('home.seeAll')}
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </div>
        {home.recommended.length > 0 ? (
          <ul className={styles.grid}>
            {home.recommended.map((show) => (
              <li key={show.id}>
                <ShowCard show={show} />
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>{t('home.emptyRecommended')}</p>
        )}
      </section>
    </div>
  );
}
