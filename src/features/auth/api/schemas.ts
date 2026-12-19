import { z } from 'zod';

/** `GET /auth/session`: the signed-in learner. Grows as screens need more of the profile. */
export const sessionUserSchema = z.object({
  id: z.string().min(1),
  displayName: z.string().min(1),
  onboardingCompleted: z.boolean(),
});

export type SessionUser = z.infer<typeof sessionUserSchema>;
