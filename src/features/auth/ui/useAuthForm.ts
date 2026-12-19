import { type SubmitEvent, useEffect, useRef, useState } from 'react';
import type { z } from 'zod';
import {
  type AuthErrorCode,
  type FieldErrors,
  formErrorCode,
  serverFieldErrors,
  validateForm,
} from '../model/formErrors';

/**
 * Submit handling shared by the auth forms: client validation first, then the request.
 * After a rejected submit, focus moves to the first invalid field so keyboard and screen reader
 * users land on what needs fixing.
 */
export function useAuthForm<T>(
  schema: z.ZodType<T>,
  submit: (data: T) => void,
  serverError: unknown,
) {
  const formRef = useRef<HTMLFormElement>(null);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (attempt === 0) return;
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [attempt]);

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateForm(schema, event.currentTarget);
    setAttempt((count) => count + 1);
    if (!result.ok) {
      setClientErrors(result.fieldErrors);
      return;
    }
    setClientErrors({});
    submit(result.data);
  };

  const fieldErrors: FieldErrors = { ...serverFieldErrors(serverError), ...clientErrors };
  const formError: AuthErrorCode | null = serverError ? formErrorCode(serverError) : null;
  return { formRef, onSubmit, fieldErrors, formError };
}
