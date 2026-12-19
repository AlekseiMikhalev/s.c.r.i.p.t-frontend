import type { OnboardingStep } from '@/shared/lib/paths';

export const ONBOARDING_STEPS: readonly OnboardingStep[] = ['profile', 'voice', 'preferences'];

/** The step a URL belongs to, e.g. `/onboarding/voice` → `voice`. */
export function stepFromPath(pathname: string): OnboardingStep {
  return ONBOARDING_STEPS.find((step) => pathname.endsWith(`/${step}`)) ?? 'profile';
}
