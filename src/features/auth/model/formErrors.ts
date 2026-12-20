import type { z } from 'zod';
import { ApiError } from '@/shared/api/errors';

const AUTH_ERROR_CODES = [
  'email',
  'passwordRequired',
  'passwordTooShort',
  'passwordTooLong',
  'nameRequired',
  'nameTooLong',
  'invalidField',
  'credentials',
  'emailTaken',
  'rateLimited',
  'resetLinkInvalid',
  'generic',
] as const;
export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

function isAuthErrorCode(value: string): value is AuthErrorCode {
  return (AUTH_ERROR_CODES as readonly string[]).includes(value);
}

export type FieldErrors = Partial<Record<string, AuthErrorCode>>;

export type Validation<T> = { ok: true; data: T } | { ok: false; fieldErrors: FieldErrors };

/** Validates a submitted form against a schema whose messages are `AuthErrorCode`s. */
export function validateForm<T>(schema: z.ZodType<T>, form: HTMLFormElement): Validation<T> {
  const values = Object.fromEntries(new FormData(form));
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path.join('.');
    fieldErrors[field] ??= isAuthErrorCode(issue.message) ? issue.message : 'invalidField';
  }
  return { ok: false, fieldErrors };
}

/** Field errors from a FastAPI 422; their English messages are replaced by a translated hint. */
export function serverFieldErrors(error: unknown): FieldErrors {
  if (!(error instanceof ApiError)) return {};
  return Object.fromEntries(
    Object.keys(error.fieldErrors).map((field) => [field, 'invalidField' as const]),
  );
}

/**
 * The message for a failed auth request. Wrong credentials get one generic message whether the
 * email exists or not, so the form never reveals which accounts exist.
 */
export function formErrorCode(error: unknown): AuthErrorCode | null {
  if (!(error instanceof ApiError)) return 'generic';
  switch (error.code) {
    case 'unauthorized':
      return 'credentials';
    case 'conflict':
      return 'emailTaken';
    case 'rate_limited':
      return 'rateLimited';
    case 'bad_request':
      // The only 400 the auth endpoints send: a reset link that is used, expired or unknown.
      return error.reason === 'invalid_token' ? 'resetLinkInvalid' : 'generic';
    case 'validation':
      // Shown next to the fields instead.
      return Object.keys(error.fieldErrors).length > 0 ? null : 'generic';
    default:
      return 'generic';
  }
}
