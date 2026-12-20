import { delay, http, HttpResponse } from 'msw';
import { type AccountSettings, db } from '@/mocks/db';
import { api } from './api';
import { localize, requestLocale } from './localize';

/*
 * Account settings and billing. Billing follows docs/adr/0007: the client asks for a Checkout or
 * Customer Portal session and is redirected to its URL. The mock returns an in-app URL that plays
 * the part of Stripe's hosted page and its redirect back.
 */

const unauthenticated = () => HttpResponse.json({ detail: 'Not authenticated' }, { status: 401 });
const invalid = (field: string, msg: string) =>
  HttpResponse.json(
    { detail: [{ loc: ['body', field], msg, type: 'value_error' }] },
    { status: 422 },
  );

const SUBTITLES = ['both', 'original', 'off'];
const RATES = [0.75, 1, 1.25];
const PORTAL_FLOWS = ['payment_method_update', 'subscription_cancel', 'manage'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function email() {
  const userId = db.session.user?.id;
  return db.session.accounts.find((account) => account.user.id === userId)?.email ?? '';
}

function isTimeZone(name: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

const settings = () => ({ email: email(), ...db.account.settings });

/** Applies a partial update; returns an error message for the first invalid field. */
function update(body: unknown): string | null {
  if (typeof body !== 'object' || body === null) return 'body';
  const { preferences, reminder, timeZone } = body as Partial<
    Record<keyof AccountSettings, unknown>
  >;
  const next = structuredClone(db.account.settings);
  if (preferences !== undefined) {
    const p = preferences as Partial<AccountSettings['preferences']>;
    if (p.subtitles !== undefined && !SUBTITLES.includes(p.subtitles)) return 'subtitles';
    if (p.playbackRate !== undefined && !RATES.includes(p.playbackRate)) return 'playbackRate';
    if (p.speakingPractice !== undefined && typeof p.speakingPractice !== 'boolean') {
      return 'speakingPractice';
    }
    if (p.offlineMode !== undefined && typeof p.offlineMode !== 'boolean') return 'offlineMode';
    next.preferences = { ...next.preferences, ...p };
  }
  if (reminder !== undefined) {
    const r = reminder as Partial<AccountSettings['reminder']>;
    if (r.enabled !== undefined && typeof r.enabled !== 'boolean') return 'enabled';
    if (r.time !== undefined && !TIME.test(r.time)) return 'time';
    next.reminder = { ...next.reminder, ...r };
  }
  if (timeZone !== undefined) {
    if (typeof timeZone !== 'string' || !isTimeZone(timeZone)) return 'timeZone';
    next.timeZone = timeZone;
  }
  db.account.settings = next;
  return null;
}

function subscription(request: Request) {
  const { subscription: s } = db.account;
  const premium = s.planId !== 'free';
  return localize(
    {
      planId: s.planId,
      status: s.status,
      renewsOn: premium ? s.renewsOn : null,
      cancelAtPeriodEnd: s.cancelAtPeriodEnd,
      hasBillingAccount: s.hasBillingAccount,
      features: premium ? s.features.premium : s.features.free,
      usage: s.usage.map((item) => ({
        ...item,
        limit: premium ? null : s.freeLimits[item.id as keyof typeof s.freeLimits],
      })),
      promo: s.planId === 'premium-annual' ? null : s.promo,
    },
    requestLocale(request),
  );
}

export const accountHandlers = [
  http.get(api('/me/settings'), async () => {
    await delay();
    if (!db.session.user) return unauthenticated();
    return HttpResponse.json(settings());
  }),

  http.patch(api('/me/settings'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const error = update(await request.json());
    if (error) return invalid(error, 'Invalid value');
    return HttpResponse.json(settings());
  }),

  http.get(api('/billing/plans'), async ({ request }) => {
    await delay();
    return HttpResponse.json(localize(db.account.plans, requestLocale(request)));
  }),

  http.get(api('/billing/subscription'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    return HttpResponse.json(subscription(request));
  }),

  http.post(api('/billing/checkout-session'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const { planId } = (await request.json()) as { planId?: unknown };
    if (!db.account.plans.some((plan) => plan.id === planId))
      return invalid('planId', 'Unknown plan');
    // Stand-in for the Stripe webhook that would follow a successful checkout.
    db.account.subscription.planId = String(planId);
    db.account.subscription.cancelAtPeriodEnd = false;
    return HttpResponse.json({ url: '/plan?checkout=success' });
  }),

  http.post(api('/billing/portal-session'), async ({ request }) => {
    await delay();
    if (!db.session.user) return unauthenticated();
    const { flow } = (await request.json()) as { flow?: unknown };
    if (typeof flow !== 'string' || !PORTAL_FLOWS.includes(flow)) {
      return invalid('flow', 'Unknown portal flow');
    }
    if (flow === 'subscription_cancel') db.account.subscription.cancelAtPeriodEnd = true;
    return HttpResponse.json({ url: '/plan?portal=returned' });
  }),
];
