import { delay, http, HttpResponse } from 'msw';
import { db } from '@/mocks/db';
import { api } from './api';
import { localize, requestLocale } from './localize';

/*
 * Notifications and learning activity. Fixture times are offsets from now, so the mock always
 * shows recent activity; the real backend stores timestamps.
 */

const unauthenticated = () => HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const DAY = 24 * 60 * 60 * 1000;

const unreadCount = () =>
  db.activity.notifications.filter((item) => !db.activity.read.has(item.id)).length;

export const activityHandlers = [
  http.get(api('/notifications/summary'), async () => {
    await delay();
    return HttpResponse.json({ unreadCount: unreadCount() });
  }),

  http.get(api('/notifications'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const items = db.activity.notifications.map((item) => ({
      id: item.id,
      kind: item.kind,
      title: item.title,
      body: item.body,
      link: item.link,
      createdAt: ago(item.minutesAgo),
      read: db.activity.read.has(item.id),
    }));
    return HttpResponse.json({
      unreadCount: unreadCount(),
      items: localize(items, requestLocale(request)),
    });
  }),

  http.post(api('/notifications/read-all'), async () => {
    await delay();
    if (!db.session.user) return unauthenticated();
    for (const item of db.activity.notifications) db.activity.read.add(item.id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post(api('/notifications/:id/read'), async ({ params }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const id = String(params.id);
    if (!db.activity.notifications.some((item) => item.id === id)) {
      return HttpResponse.json({ detail: 'Not found' }, { status: 404 });
    }
    db.activity.read.add(id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.get(api('/me/activity'), async () => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const { recent, week } = db.activity;
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    return HttpResponse.json({
      recent: recent.map(({ minutesAgo, ...item }) => ({ ...item, at: ago(minutesAgo) })),
      week: {
        episodes: week.episodes,
        speakingMinutes: week.speakingMinutes,
        wordsLearned: week.wordsLearned,
        progressDelta: week.progressDelta,
        days: week.minutes.map((minutes, index) => ({
          date: new Date(today.getTime() - (week.minutes.length - 1 - index) * DAY)
            .toISOString()
            .slice(0, 10),
          minutes,
        })),
      },
    });
  }),
];
