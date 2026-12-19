import { ArrowRight, Mail, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { useSignUp } from '../api/queries';
import { type SessionUser, signUpFormSchema } from '../api/schemas';
import styles from './AuthForms.module.css';
import { PasswordField } from './PasswordField';
import { useAuthForm } from './useAuthForm';

interface SignUpFormProps {
  onSignedUp: (user: SessionUser) => void;
}

export function SignUpForm({ onSignedUp }: SignUpFormProps) {
  const { t } = useTranslation('auth');
  const signUp = useSignUp();
  const { formRef, onSubmit, fieldErrors, formError } = useAuthForm(
    signUpFormSchema,
    (form) => {
      signUp.mutate(form, { onSuccess: onSignedUp });
    },
    signUp.error,
  );
  const error = (field: string) => {
    const code = fieldErrors[field];
    return code && t(`errors.${code}`);
  };

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={onSubmit}>
      <TextField
        name="displayName"
        autoComplete="given-name"
        label={t('fields.name')}
        icon={<UserRound />}
        error={error('displayName')}
        required
      />
      <TextField
        name="email"
        type="email"
        autoComplete="email"
        label={t('fields.email')}
        icon={<Mail />}
        error={error('email')}
        required
      />
      <PasswordField
        name="password"
        autoComplete="new-password"
        label={t('fields.newPassword')}
        error={error('password')}
        minLength={8}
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
        trailingIcon={<ArrowRight aria-hidden="true" />}
        disabled={signUp.isPending}
      >
        {signUp.isPending ? t('submitting') : t('signUp.submit')}
      </Button>
    </form>
  );
}
