import { Bell, CalendarDays, ChevronRight, Goal } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { paths } from '@/shared/lib/paths';
import { useUpdateSettings } from '../api/queries';
import type { Settings } from '../api/schemas';
import panel from './Panel.module.css';
import styles from './ProfileCard.module.css';
import { Switch } from './Switch';

interface ProfileCardProps {
  name: string;
  avatarUrl: string | null;
  /** e.g. "Spanish learner". */
  role: string;
  goal: string | null;
  dailyMinutes: number | null;
  reminder: Settings['reminder'];
}

/** Who the learner is, their goal and daily plan, and the practice reminder. */
export function ProfileCard({
  name,
  avatarUrl,
  role,
  goal,
  dailyMinutes,
  reminder,
}: ProfileCardProps) {
  const { t } = useTranslation('account');
  const update = useUpdateSettings();
  const [editing, setEditing] = useState(false);
  const editorId = useId();
  const switchLabelId = useId();
  const timeId = useId();

  return (
    <section className={`${panel.panel} ${styles.card}`} aria-labelledby="profile-name">
      <div className={styles.identity}>
        {avatarUrl ? (
          <img className={styles.avatar} src={avatarUrl} alt="" width={160} height={160} />
        ) : (
          <span className={styles.avatar} aria-hidden="true">
            {name.charAt(0)}
          </span>
        )}
        <div>
          <h2 id="profile-name" className={styles.name}>
            {name}
          </h2>
          <p className={styles.role}>{role}</p>
        </div>
      </div>

      <ul className={panel.rows}>
        <li>
          <Link className={panel.row} to={paths.onboarding('profile')}>
            <span className={panel.rowIcon} aria-hidden="true">
              <Goal />
            </span>
            <span className={panel.rowText}>
              <span className={panel.rowLabel}>{t('profile.goals')}</span>
              <span className={panel.rowDetail}>{goal ?? t('profile.notSet')}</span>
            </span>
            <ChevronRight className={panel.chevron} aria-hidden="true" />
          </Link>
        </li>
        <li>
          <Link className={panel.row} to={paths.onboarding('preferences')}>
            <span className={panel.rowIcon} aria-hidden="true">
              <CalendarDays />
            </span>
            <span className={panel.rowText}>
              <span className={panel.rowLabel}>{t('profile.plan')}</span>
              <span className={panel.rowDetail}>
                {dailyMinutes === null
                  ? t('profile.notSet')
                  : t('profile.dailyMinutes', { count: dailyMinutes })}
              </span>
            </span>
            <ChevronRight className={panel.chevron} aria-hidden="true" />
          </Link>
        </li>
        <li>
          <button
            type="button"
            className={panel.row}
            aria-expanded={editing}
            aria-controls={editorId}
            onClick={() => {
              setEditing((value) => !value);
            }}
          >
            <span className={panel.rowIcon} aria-hidden="true">
              <Bell />
            </span>
            <span className={panel.rowText}>
              <span className={panel.rowLabel}>{t('profile.reminders')}</span>
              <span className={panel.rowDetail}>
                {reminder.enabled
                  ? t('profile.reminderOn', { time: reminder.time })
                  : t('profile.reminderOff')}
              </span>
            </span>
            <ChevronRight
              className={`${panel.chevron} ${editing ? styles.open : ''}`}
              aria-hidden="true"
            />
          </button>
          <div id={editorId} className={styles.editor} hidden={!editing}>
            <div className={styles.field}>
              <span id={switchLabelId}>{t('profile.reminderDaily')}</span>
              <Switch
                checked={reminder.enabled}
                labelledBy={switchLabelId}
                onChange={(enabled) => {
                  update.mutate({ reminder: { enabled } });
                }}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor={timeId}>{t('profile.reminderTime')}</label>
              <input
                id={timeId}
                className={styles.time}
                type="time"
                value={reminder.time}
                disabled={!reminder.enabled}
                onChange={(event) => {
                  if (event.target.value) update.mutate({ reminder: { time: event.target.value } });
                }}
              />
            </div>
            {update.isError && (
              <p className={panel.error} role="alert">
                {t('saveFailed')}
              </p>
            )}
          </div>
        </li>
      </ul>
    </section>
  );
}
