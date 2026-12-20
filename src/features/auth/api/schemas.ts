import { z } from 'zod';
import { assetUrlSchema, languageTagSchema } from '@/shared/api/schemas';

/** `GET /auth/session`: the signed-in learner. Grows as screens need more of the profile. */
export const sessionUserSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  avatarUrl: assetUrlSchema.nullable(),
  onboardingCompleted: z.boolean(),
});
export type SessionUser = z.infer<typeof sessionUserSchema>;

/** `GET /public/landing`: what the signed-out welcome page needs. */
export const landingSchema = z.object({
  targetLanguage: languageTagSchema,
  heroImageUrl: assetUrlSchema,
  /** The "watch the demo" video; the button is hidden until there is one. */
  demoVideoUrl: assetUrlSchema.nullable(),
});

export const oauthStartSchema = z.object({ authorizationUrl: z.string().min(1) });
export type OAuthProvider = 'google' | 'apple';

/*
 * Form schemas. Messages are `AuthErrorCode`s (model/formErrors.ts), translated as `errors.<code>`;
 * the server validates again and its 422 field errors are shown next to the same fields.
 */
const email = z.email('email').max(254, 'email');

export const signInFormSchema = z.object({
  email,
  password: z.string().min(1, 'passwordRequired').max(128),
});
export type SignInForm = z.infer<typeof signInFormSchema>;

export const signUpFormSchema = z.object({
  displayName: z.string().trim().min(1, 'nameRequired').max(60, 'nameTooLong'),
  email,
  password: z.string().min(8, 'passwordTooShort').max(128, 'passwordTooLong'),
});
export type SignUpForm = z.infer<typeof signUpFormSchema>;

export const resetFormSchema = z.object({ email });
export type ResetForm = z.infer<typeof resetFormSchema>;

/** The new password, chosen from the emailed reset link (`/signin?mode=reset&token=…`). */
export const newPasswordFormSchema = z.object({
  password: z.string().min(8, 'passwordTooShort').max(128, 'passwordTooLong'),
});
export type NewPasswordForm = z.infer<typeof newPasswordFormSchema>;
