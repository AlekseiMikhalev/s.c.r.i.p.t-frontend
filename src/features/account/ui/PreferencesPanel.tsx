import { Captions, Download, Gauge, Languages, Mic } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { useTranslation } from 'react-i18next';
import { LocaleSwitcher } from '@/shared/i18n/LocaleSwitcher';
import { useUpdateSettings } from '../api/queries';
import { PLAYBACK_RATES, type Settings, SUBTITLE_PREFERENCES } from '../api/schemas';
import panel from './Panel.module.css';
import styles from './PreferencesPanel.module.css';
import { Switch } from './Switch';

interface RowProps {
  icon: ReactNode;
  label: string;
  labelId: string;
  description?: string;
  descriptionId?: string;
  control: ReactNode;
}

function Row({ icon, label, labelId, description, descriptionId, control }: RowProps) {
  return (
    <li className={styles.row}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.text}>
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        {description && (
          <span id={descriptionId} className={styles.description}>
            {description}
          </span>
        )}
      </span>
      {control}
    </li>
  );
}

/** Learning preferences; every change is saved immediately. */
export function PreferencesPanel({ preferences }: { preferences: Settings['preferences'] }) {
  const { t } = useTranslation('account');
  const update = useUpdateSettings();
  const id = useId();
  const ids = (name: string) => `${id}-${name}`;

  return (
    <section className={`${panel.panel} ${styles.panel}`} aria-labelledby={ids('title')}>
      <h2 id={ids('title')} className={panel.title}>
        {t('preferences.title')}
      </h2>
      <ul className={styles.rows}>
        <Row
          icon={<Languages />}
          label={t('preferences.interfaceLanguage')}
          labelId={ids('locale')}
          control={<LocaleSwitcher className={styles.select} />}
        />
        <Row
          icon={<Captions />}
          label={t('preferences.subtitles')}
          labelId={ids('subtitles')}
          control={
            <select
              className={styles.select}
              aria-labelledby={ids('subtitles')}
              value={preferences.subtitles}
              onChange={(event) => {
                const subtitles = SUBTITLE_PREFERENCES.find((mode) => mode === event.target.value);
                if (subtitles) update.mutate({ preferences: { subtitles } });
              }}
            >
              {SUBTITLE_PREFERENCES.map((mode) => (
                <option key={mode} value={mode}>
                  {t(`preferences.subtitleModes.${mode}`)}
                </option>
              ))}
            </select>
          }
        />
        <Row
          icon={<Gauge />}
          label={t('preferences.speed')}
          labelId={ids('speed')}
          control={
            <select
              className={styles.select}
              aria-labelledby={ids('speed')}
              value={preferences.playbackRate}
              onChange={(event) => {
                update.mutate({ preferences: { playbackRate: Number(event.target.value) } });
              }}
            >
              {PLAYBACK_RATES.map((rate) => (
                <option key={rate} value={rate}>
                  {rate === 1 ? t('preferences.normalSpeed') : `${rate}×`}
                </option>
              ))}
            </select>
          }
        />
        <Row
          icon={<Mic />}
          label={t('preferences.speaking')}
          labelId={ids('speaking')}
          description={t('preferences.speakingHint')}
          descriptionId={ids('speaking-hint')}
          control={
            <Switch
              checked={preferences.speakingPractice}
              labelledBy={ids('speaking')}
              describedBy={ids('speaking-hint')}
              onChange={(speakingPractice) => {
                update.mutate({ preferences: { speakingPractice } });
              }}
            />
          }
        />
        <Row
          icon={<Download />}
          label={t('preferences.offline')}
          labelId={ids('offline')}
          description={t('preferences.offlineHint')}
          descriptionId={ids('offline-hint')}
          control={
            <Switch
              checked={preferences.offlineMode}
              labelledBy={ids('offline')}
              describedBy={ids('offline-hint')}
              onChange={(offlineMode) => {
                update.mutate({ preferences: { offlineMode } });
              }}
            />
          }
        />
      </ul>
      {update.isError && (
        <p className={panel.error} role="alert">
          {t('saveFailed')}
        </p>
      )}
    </section>
  );
}
