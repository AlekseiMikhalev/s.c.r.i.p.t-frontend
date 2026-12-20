import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button, ButtonLink } from '@/shared/ui/Button';
import { useConfirmPasswordReset } from '../api/queries';
import { newPasswordFormSchema } from '../api/schemas';
import { authHref } from '../model/authMode';
import styles from './AuthForms.module.css';
import { PasswordField } from './PasswordField';
import { useAuthForm } from './useAuthForm';

interface NewPasswordFormProps {
  /** The one-time token from the emailed link. */
  token: string;
}

/** Second half of a password reset: the learner arrived from the email and picks a new password. */
export function NewPasswordForm({ token }: NewPasswordFormProps) {
  const { t } = useTranslation('auth');
  const confirm = useConfirmPasswordReset();
  const { formRef, onSubmit, fieldErrors, formError } = useAuthForm(
    newPasswordFormSchema,
    (form) => {
      confirm.mutate({ token, ...form });
    },
    confirm.error,
  );
  const passwordError = fieldErrors.password;

  if (confirm.isSuccess) {
    return (
      <div className={styles.form}>
        <p className={styles.success} role="status">
          {t('newPassword.done')}
        </p>
        <ButtonLink
          variant="primary"
          size="lg"
          className={styles.wide}
          to={authHref('signin', null)}
        >
          {t('newPassword.logIn')}
        </ButtonLink>
      </div>
    );
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={onSubmit}>
      <p className={styles.lead}>{t('newPassword.body')}</p>
      <PasswordField
        name="password"
        autoComplete="new-password"
        label={t('fields.newPassword')}
        error={passwordError && t(`errors.${passwordError}`)}
        minLength={8}
        required
      />
      {formError && (
        <p className={styles.alert} role="alert">
          {t(`errors.${formError}`)}{' '}
          {formError === 'resetLinkInvalid' && (
            <Link to={authHref('reset', null)}>{t('newPassword.requestAgain')}</Link>
          )}
        </p>
      )}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        className={styles.wide}
        disabled={confirm.isPending}
      >
        {confirm.isPending ? t('submitting') : t('newPassword.submit')}
      </Button>
    </form>
  );
}
