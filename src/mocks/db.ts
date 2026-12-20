import accountSeed from './data/account.json';
import activitySeed from './data/activity.json';
import authSeed from './data/auth.json';
import catalogSeed from './data/catalog.json';
import episodeSeed from './data/episodes.json';
import learningSeed from './data/learning.json';
import onboardingSeed from './data/onboarding.json';
import sessionSeed from './data/session.json';

export interface MockUser {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  onboardingCompleted: boolean;
}
interface MockAccount {
  email: string;
  password: string;
  userId: string;
  user: MockUser;
}

export interface AccountSettings {
  preferences: {
    subtitles: 'both' | 'original' | 'off';
    playbackRate: number;
    speakingPractice: boolean;
    offlineMode: boolean;
  };
  reminder: { enabled: boolean; time: string };
  /** IANA name; day boundaries (streaks, "today") and reminder times use it. */
  timeZone: string;
}

interface ReviewSchedule {
  /** The current spacing between reviews. */
  intervalDays: number;
  /** 0 = due today. */
  dueInDays: number;
}

interface LearningProfile {
  targetLanguage: string;
  level: string | null;
  levelSource: 'self' | 'assessment' | null;
  goal: string | null;
  interests: string[];
  dailyMinutes: number | null;
}

/**
 * In-memory state of the mock backend, seeded from the JSON fixtures in `./data`.
 * Handlers read and mutate it, so a mutation (e.g. sign-out) is visible to later requests.
 * The fixtures' shapes are checked against the app's zod schemas by contract tests.
 */
function seed() {
  /** Demo credentials (mock only; a real backend stores password hashes). */
  const accounts: MockAccount[] = authSeed.accounts.map((account) => ({
    ...account,
    user: structuredClone(sessionSeed.user),
  }));
  const user: MockUser | null = accounts[0]?.user ?? null;
  return {
    session: {
      /** The signed-in account's user (the demo learner starts signed in). */
      user,
      accounts,
      failedSignIns: 0,
    },
    landing: { ...authSeed.landing, demoVideoUrl: authSeed.landing.demoVideoUrl as string | null },
    catalog: {
      shows: catalogSeed.shows,
      learner: catalogSeed.learner,
      recommended: catalogSeed.recommended,
      continueWatching: catalogSeed.continueWatching as typeof catalogSeed.continueWatching | null,
      /** `<showId>/<episodeId>` → progress 0..1. */
      progress: new Map(Object.entries(catalogSeed.progress)),
      learningList: new Set(catalogSeed.learningList),
    },
    activity: {
      /** Ids of read notifications; the rest are unread. */
      read: new Set(activitySeed.notifications.filter((item) => item.read).map((item) => item.id)),
      notifications: activitySeed.notifications,
      recent: activitySeed.recent,
      week: activitySeed.week,
    },
    account: {
      settings: structuredClone(accountSeed.settings) as AccountSettings,
      plans: accountSeed.plans,
      subscription: { ...accountSeed.subscription },
    },
    episodes: {
      characters: episodeSeed.characters,
      /** The one fully scripted episode; the mock serves it for every episode (see handlers). */
      content: episodeSeed.episode,
      /** showId → chosen character. */
      characterByShow: new Map<string, string>([['la-nueva-vida', 'alba']]),
      /** `<showId>/<episodeId>` → finished journey steps. */
      completedSteps: new Map<string, Set<string>>(),
      /** `<showId>/<episodeId>` → turnId → verdict. */
      answers: new Map<string, Map<string, 'great' | 'almost' | 'retry'>>(),
      /** `<showId>/<episodeId>` → chosen decision option. */
      decisions: new Map<string, string>(),
    },
    /** Saved vocabulary term ids. */
    vocabulary: new Set<string>(['amigo']),
    learning: {
      /** Words from episode 1, on top of the scripted episode's terms. */
      extraWords: learningSeed.extraWords,
      images: learningSeed.images as Record<string, string>,
      reviewedToday: learningSeed.reviewedToday,
      schedule: new Map<string, ReviewSchedule>(Object.entries(learningSeed.schedule)),
      /** Today's review order; answering "again" sends a word to the back. */
      queue: Object.entries(learningSeed.schedule)
        .filter(([, schedule]) => schedule.dueInDays === 0)
        .map(([id]) => id),
      progress: learningSeed.progress,
    },
    onboarding: {
      options: onboardingSeed.options,
      voiceAssessment: onboardingSeed.voiceAssessment,
      profile: structuredClone(onboardingSeed.profile) as LearningProfile,
      newProfile: (): LearningProfile => structuredClone(onboardingSeed.newProfile),
      /** Answers to the current voice assessment: promptId → answer length (scoring stand-in). */
      answers: new Map<string, number>(),
    },
  };
}

export const db = seed();

/** Restores the seed state; tests call it after each test. */
export function resetDb(): void {
  Object.assign(db, seed());
}
