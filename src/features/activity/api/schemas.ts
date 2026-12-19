import { z } from 'zod';

const count = z.number().int().nonnegative();

export const NOTIFICATION_KINDS = [
  'streak',
  'achievement',
  'episode',
  'progress',
  'reminder',
] as const;

/** `GET /notifications`. */
export const notificationsSchema = z.object({
  unreadCount: count,
  items: z.array(
    z.object({
      id: z.string().min(1),
      kind: z.enum(NOTIFICATION_KINDS),
      title: z.string(),
      body: z.string(),
      createdAt: z.iso.datetime({ offset: true }),
      read: z.boolean(),
      /** In-app path the notification opens; checked again before use. */
      link: z.string().nullable(),
    }),
  ),
});
export type Notification = z.infer<typeof notificationsSchema>['items'][number];

const at = z.iso.datetime({ offset: true });

/** One thing the learner did, as data; the UI words it in the interface language. */
const recentSchema = z.discriminatedUnion('kind', [
  z.object({
    id: z.string(),
    kind: z.literal('episode'),
    at,
    episode: z.object({ number: z.number().int().positive(), title: z.string() }),
  }),
  z.object({ id: z.string(), kind: z.literal('speaking'), at, minutes: count }),
  z.object({ id: z.string(), kind: z.literal('vocabulary'), at, count }),
  z.object({ id: z.string(), kind: z.literal('streak'), at, days: count }),
]);
export type RecentActivity = z.infer<typeof recentSchema>;

/** `GET /me/activity`: recent activity and the last seven days. */
export const activitySchema = z.object({
  recent: z.array(recentSchema),
  week: z.object({
    episodes: count,
    speakingMinutes: count,
    wordsLearned: count,
    /** Change in overall progress, in percentage points. */
    progressDelta: z.number().int(),
    days: z.array(z.object({ date: z.iso.date(), minutes: count })),
  }),
});
export type Activity = z.infer<typeof activitySchema>;
