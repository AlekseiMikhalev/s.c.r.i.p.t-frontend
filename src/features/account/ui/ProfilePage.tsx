import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { sessionQueryOptions } from '@/features/auth';
import { learningProfileQueryOptions } from '@/features/onboarding';
import { PageTitle } from '@/shared/ui/PageTitle';
import { settingsQueryOptions } from '../api/queries';
import { AccountPanel } from './AccountPanel';
import { LevelPanel } from './LevelPanel';
import { PreferencesPanel } from './PreferencesPanel';
import { ProfileCard } from './ProfileCard';
import styles from './ProfilePage.module.css';

/** Profile & settings: who the learner is, their goals, preferences, level and account. */
export function ProfilePage() {
  const { t, i18n } = useTranslation('account');
  const { data: user } = useSuspenseQuery(sessionQueryOptions);
  const { data: profile } = useSuspenseQuery(learningProfileQueryOptions());
  const { data: settings } = useSuspenseQuery(settingsQueryOptions());

  const code = profile.targetLanguage.split('-')[0] ?? profile.targetLanguage;
  const language = new Intl.DisplayNames([i18n.language], { type: 'language' }).of(code) ?? code;

  return (
    <div className={styles.page}>
      <PageTitle eyebrow={t('profile.eyebrow')} title={t('profile.title')} />
      <div className={styles.grid}>
        <ProfileCard
          name={user?.displayName ?? ''}
          avatarUrl={user?.avatarUrl ?? null}
          role={t('profile.learner', { language })}
          goal={profile.goal && t(`profile.goal.${profile.goal}`, { language })}
          dailyMinutes={profile.dailyMinutes}
          reminder={settings.reminder}
        />
        <PreferencesPanel preferences={settings.preferences} />
        <LevelPanel level={profile.level} />
        <AccountPanel email={settings.email} />
      </div>
    </div>
  );
}
