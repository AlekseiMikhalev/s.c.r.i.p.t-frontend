import { z } from 'zod';
import { assetUrlSchema } from '@/shared/api/schemas';

const count = z.number().int().nonnegative();

export const SUBTITLE_PREFERENCES = ['both', 'original', 'off'] as const;
export const PLAYBACK_RATES = [0.75, 1, 1.25] as const;

/** `GET/PATCH /me/settings`. */
export const settingsSchema = z.object({
  email: z.email(),
  preferences: z.object({
    subtitles: z.enum(SUBTITLE_PREFERENCES),
    playbackRate: z.number().positive(),
    speakingPractice: z.boolean(),
    offlineMode: z.boolean(),
  }),
  reminder: z.object({ enabled: z.boolean(), time: z.string().regex(/^\d{2}:\d{2}$/) }),
  /** IANA time zone; the backend uses it for streaks, "today" and reminder times. */
  timeZone: z.string().min(1),
});
export type Settings = z.infer<typeof settingsSchema>;
export interface SettingsUpdate {
  preferences?: Partial<Settings['preferences']>;
  reminder?: Partial<Settings['reminder']>;
  timeZone?: string;
}

/** Amounts are in the currency's minor unit (cents), as Stripe sends them. */
const moneySchema = z.object({ amount: count, currency: z.string().length(3) });
export type Money = z.infer<typeof moneySchema>;

/** `GET /billing/plans`: prices come from the backend, never from the client. */
export const plansSchema = z.array(
  z.object({
    id: z.string().min(1),
    name: z.string(),
    tagline: z.string(),
    features: z.array(z.string()),
    price: moneySchema,
    interval: z.enum(['month', 'year']).nullable(),
    /** The undiscounted price, shown struck through. */
    compareAt: moneySchema.nullable(),
    highlighted: z.boolean(),
  }),
);
export type Plan = z.infer<typeof plansSchema>[number];

export const USAGE_METRICS = ['episodes', 'speaking', 'words', 'practice'] as const;

/** `GET /billing/subscription`: the learner's plan and this month's usage. */
export const subscriptionSchema = z.object({
  planId: z.string(),
  status: z.enum(['active', 'trialing', 'past_due', 'canceled']),
  renewsOn: z.iso.date().nullable(),
  cancelAtPeriodEnd: z.boolean(),
  /** Whether a billing account exists, i.e. the Customer Portal can be opened. */
  hasBillingAccount: z.boolean(),
  features: z.array(z.string()),
  usage: z.array(z.object({ id: z.enum(USAGE_METRICS), used: count, limit: count.nullable() })),
  promo: z.object({ title: z.string(), body: z.string(), imageUrl: assetUrlSchema }).nullable(),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

/** A Stripe-hosted page to send the learner to. */
export const billingSessionSchema = z.object({ url: z.string().min(1) });

/** Where the Customer Portal opens; `manage` is its home page (plan, cancellation, invoices). */
export const PORTAL_FLOWS = ['payment_method_update', 'subscription_cancel', 'manage'] as const;
export type PortalFlow = (typeof PORTAL_FLOWS)[number];
