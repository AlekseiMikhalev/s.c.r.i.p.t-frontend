import type { EpisodeStep } from '@/shared/lib/paths';
import { JOURNEY_STEPS, type JourneyStep } from '../api/schemas';

/** The step after `step` in the episode, or `null` after the recap. */
export function nextJourneyStep(step: JourneyStep): JourneyStep | null {
  return JOURNEY_STEPS[JOURNEY_STEPS.indexOf(step) + 1] ?? null;
}

export function isJourneyStep(step: EpisodeStep): step is JourneyStep {
  return (JOURNEY_STEPS as readonly string[]).includes(step);
}
