import { ChevronDown, CreditCard, LogOut, UserRound } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { type SessionUser, useSignOut } from '@/features/auth';
import { LocaleSwitcher } from '@/shared/i18n/LocaleSwitcher';
import { paths } from '@/shared/lib/paths';
import styles from './AccountMenu.module.css';

interface AccountMenuProps {
  user: SessionUser;
}

/**
 * Disclosure (button + panel), not an ARIA menu: it holds links, a select and a button, which
 * keep their native keyboard behaviour. Closes on Escape, outside click and navigation.
 */
export function AccountMenu({ user }: AccountMenuProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
  };

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={t('shell.accountMenu', { name: user.displayName })}
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        {user.avatarUrl ? (
          <img className={styles.avatar} src={user.avatarUrl} alt="" width={40} height={40} />
        ) : (
          <span className={styles.avatar} aria-hidden="true">
            {user.displayName.charAt(0)}
          </span>
        )}
        <span className={styles.name} aria-hidden="true">
          {user.displayName}
        </span>
        <ChevronDown className={styles.chevron} aria-hidden="true" />
      </button>

      <div id={panelId} className={styles.panel} hidden={!open}>
        <ul className={styles.list}>
          <li>
            <Link className={styles.item} to={paths.profile()} onClick={close}>
              <UserRound aria-hidden="true" />
              {t('shell.profile')}
            </Link>
          </li>
          <li>
            <Link className={styles.item} to={paths.subscription()} onClick={close}>
              <CreditCard aria-hidden="true" />
              {t('shell.subscription')}
            </Link>
          </li>
          <li className={styles.locale}>
            <LocaleSwitcher className={styles.select} />
          </li>
          <li>
            <button
              type="button"
              className={styles.item}
              disabled={signOut.isPending}
              onClick={() => {
                signOut.mutate(undefined, {
                  onSuccess: () => void navigate(paths.signIn(), { replace: true }),
                });
              }}
            >
              <LogOut aria-hidden="true" />
              {t('shell.signOut')}
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
}
