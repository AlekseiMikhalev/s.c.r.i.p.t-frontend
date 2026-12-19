/**
 * The 19 approved S.C.R.I.P.T. Learner Studio screen designs, in product-flow order.
 *
 * This manifest is the single source of truth for the mockup viewer's routes. As screens are
 * rebuilt as production React UI, they move out of this viewer and into their own feature.
 */
export interface ScreenDefinition {
  /** 1-based position in the approved product flow. */
  readonly id: number;
  readonly title: string;
  readonly path: `/${string}`;
  /** Public URL of the optimized WebP mockup (served from /public). */
  readonly image: `/images/mockups/${string}.webp`;
  readonly description: string;
}

export const screenManifest = [
  {
    id: 1,
    title: 'Welcome',
    path: '/',
    image: '/images/mockups/01-welcome.webp',
    description: 'Cinematic introduction to S.C.R.I.P.T. Learner Studio.',
  },
  {
    id: 2,
    title: 'Sign in',
    path: '/signin',
    image: '/images/mockups/02-sign-in.webp',
    description: 'Warm glass sign-in experience.',
  },
  {
    id: 3,
    title: 'Language profile',
    path: '/onboarding',
    image: '/images/mockups/03-language-profile.webp',
    description: 'Language, current level and learning goal setup.',
  },
  {
    id: 4,
    title: 'Voice assessment',
    path: '/voice',
    image: '/images/mockups/04-voice-assessment.webp',
    description: 'Optional conversational speaking assessment.',
  },
  {
    id: 5,
    title: 'Home',
    path: '/home',
    image: '/images/mockups/05-home.webp',
    description: 'Learner home and story continuation.',
  },
  {
    id: 6,
    title: 'Explore catalog',
    path: '/explore',
    image: '/images/mockups/06-explore.webp',
    description: 'Browse immersive language-learning series.',
  },
  {
    id: 7,
    title: 'Show details',
    path: '/show',
    image: '/images/mockups/07-show-details.webp',
    description: 'Series overview and episode selection.',
  },
  {
    id: 8,
    title: 'Character selection',
    path: '/character',
    image: '/images/mockups/08-character-selection.webp',
    description: 'Choose a character perspective.',
  },
  {
    id: 9,
    title: 'Episode briefing',
    path: '/briefing',
    image: '/images/mockups/09-episode-briefing.webp',
    description: 'Episode synopsis and learning objectives.',
  },
  {
    id: 10,
    title: 'Cinematic player',
    path: '/player',
    image: '/images/mockups/10-cinematic-player.webp',
    description: 'Immersive episode playback and contextual vocabulary.',
  },
  {
    id: 11,
    title: 'Interactive conversation',
    path: '/conversation',
    image: '/images/mockups/11-interactive-conversation.webp',
    description: 'Learner voice interaction with story characters.',
  },
  {
    id: 12,
    title: 'Learning assistance',
    path: '/assist',
    image: '/images/mockups/12-learning-assistance.webp',
    description: 'Progressive hints, explanations and practice.',
  },
  {
    id: 13,
    title: 'Narrative decision',
    path: '/decision',
    image: '/images/mockups/13-narrative-decision.webp',
    description: 'Meaningful story choice and consequence preview.',
  },
  {
    id: 14,
    title: 'Episode recap',
    path: '/recap',
    image: '/images/mockups/14-episode-recap.webp',
    description: 'Episode completion and learning feedback.',
  },
  {
    id: 15,
    title: 'Vocabulary review',
    path: '/vocabulary',
    image: '/images/mockups/15-vocabulary-review.webp',
    description: 'Active recall and spaced repetition.',
  },
  {
    id: 16,
    title: 'Learning progress',
    path: '/progress',
    image: '/images/mockups/16-learning-progress.webp',
    description: 'Skill progress, series progress and next goal.',
  },
  {
    id: 17,
    title: 'Profile & settings',
    path: '/profile',
    image: '/images/mockups/17-profile-settings.webp',
    description: 'Learner preferences, goals, account and privacy.',
  },
  {
    id: 18,
    title: 'Subscription & usage',
    path: '/plan',
    image: '/images/mockups/18-subscription-usage.webp',
    description: 'Plan comparison, usage and subscription management.',
  },
  {
    id: 19,
    title: 'Notifications & activity',
    path: '/activity',
    image: '/images/mockups/19-notifications-activity.webp',
    description: 'Notifications, recent learning activity and weekly overview.',
  },
] as const satisfies readonly ScreenDefinition[];

/** The viewer lives here, so every design stays available next to the real screens. */
export const MOCKUPS_BASE = '/mockups';

export function mockupUrl(screenPath: string): string {
  return screenPath === '/' ? MOCKUPS_BASE : `${MOCKUPS_BASE}${screenPath}`;
}

export function formatScreenNumber(id: number): string {
  return String(id).padStart(2, '0');
}
