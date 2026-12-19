import { ArrowRight, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/shared/ui/Button';
import { TextField } from '@/shared/ui/TextField';
import { useSignIn } from '../api/queries';
import { type SessionUser, signInFormSchema } from '../api/schemas';
import styles from './AuthForms.module.css';
import { PasswordField } from './PasswordField';
import { useAuthForm } from './useAuthForm';

interface SignInFormProps {
  onSignedIn: (user: SessionUser) => void;
  resetHref: string;
}

export function SignInForm({ onSignedIn, resetHref }: SignInFormProps) {
  const { t } = useTranslation('auth');
  const signIn = useSignIn();
  const { formRef, onSubmit, fieldErrors, formError } = useAuthForm(
    signInFormSchema,
    (form) => {
      signIn.mutate(form, { onSuccess: onSignedIn });
    },
    signIn.error,
  );
  const error = (field: string) => {
    const code = fieldErrors[field];
    return code && t(`errors.${code}`);
  };

  return (
    <form ref={formRef} className={styles.form} noValidate onSubmit={onSubmit}>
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
        autoComplete="current-password"
        label={t('fields.password')}
        error={error('password')}
        required
      />
      <Link className={styles.forgot} to={resetHref}>
        {t('signIn.forgot')}
      </Link>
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
        disabled={signIn.isPending}
      >
        {signIn.isPending ? t('submitting') : t('signIn.submit')}
      </Button>
    </form>
  );
}
