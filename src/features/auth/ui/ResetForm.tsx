import { Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { useRequestPasswordReset } from '../api/queries';
import { resetFormSchema } from '../api/schemas';
import styles from './AuthForms.module.css';
import { useAuthForm } from './useAuthForm';

export function ResetForm() {
  const { t } = useTranslation('auth');
  const reset = useRequestPasswordReset();
  const { formRef, onSubmit, fieldErrors, formError } = useAuthForm(
    resetFormSchema,
    (form) => {
      reset.mutate(form);
    },
    reset.error,
  );
  const emailError = fieldErrors.email;

  if (reset.isSuccess) {
    return (
      <p className={styles.success} role="status">
        {t('reset.sent', { email: reset.variables.email })}
      </p>
    );
  }

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={onSubmit}>
      <p className={styles.lead}>{t('reset.body')}</p>
      <TextField
        name="email"
        type="email"
        autoComplete="email"
        label={t('fields.email')}
        icon={<Mail />}
        error={emailError && t(`errors.${emailError}`)}
        required
      />
      {formError && (
        <p className={styles.alert} role="alert">
          {t(`errors.${formError}`)}
        </p>
      )}
      <Button
        type="submit"
        variant="primary"
        size="lg"
        className={styles.wide}
        disabled={reset.isPending}
      >
        {reset.isPending ? t('submitting') : t('reset.submit')}
      </Button>
    </form>
  );
}
