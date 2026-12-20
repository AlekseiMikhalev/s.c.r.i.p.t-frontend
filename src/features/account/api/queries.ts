import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiContractError } from '@/shared/api/errors';
import { apiRequest } from '@/shared/api/http';
import { leaveApp } from '@/shared/lib/browser';
import { isAllowedExternalUrl, safeRedirect } from '@/shared/lib/safeRedirect';
import {
  billingSessionSchema,
  plansSchema,
  type PortalFlow,
  type Settings,
  type SettingsUpdate,
  settingsSchema,
  subscriptionSchema,
} from './schemas';

/** Stripe's hosted pages (docs/adr/0007). A new provider changes this list and nothing else. */
const BILLING_ORIGINS = ['https://checkout.stripe.com', 'https://billing.stripe.com'] as const;

export const accountKeys = {
  settings: ['me', 'settings'] as const,
  plans: ['billing', 'plans'] as const,
  subscription: ['billing', 'subscription'] as const,
};

export const settingsQueryOptions = () =>
  queryOptions({
    queryKey: accountKeys.settings,
    queryFn: ({ signal }) => apiRequest('/me/settings', settingsSchema, { signal }),
  });

export const plansQueryOptions = () =>
  queryOptions({
    queryKey: accountKeys.plans,
    queryFn: ({ signal }) => apiRequest('/billing/plans', plansSchema, { signal }),
    staleTime: 5 * 60_000,
  });

export const subscriptionQueryOptions = () =>
  queryOptions({
    queryKey: accountKeys.subscription,
    queryFn: ({ signal }) => apiRequest('/billing/subscription', subscriptionSchema, { signal }),
  });

const merge = (settings: Settings, update: SettingsUpdate): Settings => ({
  ...settings,
  preferences: { ...settings.preferences, ...update.preferences },
  reminder: { ...settings.reminder, ...update.reminder },
  timeZone: update.timeZone ?? settings.timeZone,
});

/** Saves part of the settings, optimistically; reverts if the server refuses. */
export function useUpdateSettings() {
  const queryClient = useQueryClient();
  const { queryKey } = settingsQueryOptions();
  return useMutation({
    mutationFn: (update: SettingsUpdate) =>
      apiRequest('/me/settings', settingsSchema, { method: 'PATCH', body: update }),
    onMutate: async (update) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      if (previous) queryClient.setQueryData(queryKey, merge(previous, update));
      return { previous };
    },
    onError: (_error, _update, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
    },
    onSuccess: (settings) => {
      queryClient.setQueryData(queryKey, settings);
    },
  });
}

/**
 * Asks the backend for a billing session and leaves for it. Returns an in-app path instead when
 * the backend answers with one (e.g. a change that needs no payment, or the mock backend), so the
 * caller can navigate without reloading the app.
 */
async function openBillingSession(
  path: '/billing/checkout-session' | '/billing/portal-session',
  body: unknown,
): Promise<string | null> {
  const { url } = await apiRequest(path, billingSessionSchema, { method: 'POST', body });
  if (!isAllowedExternalUrl(url, BILLING_ORIGINS)) {
    throw new ApiContractError(path, 'url is not an allowed billing origin');
  }
  const inApp = safeRedirect(url, '');
  if (inApp) return inApp;
  leaveApp(url);
  return null;
}

/** Starts Stripe Checkout for a plan; promotion codes are entered on Stripe's page. */
export function useStartCheckout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ planId }: { planId: string }) =>
      openBillingSession('/billing/checkout-session', { planId }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.subscription }),
  });
}

/** Opens the Stripe Customer Portal at a specific flow. */
export function useOpenBillingPortal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ flow }: { flow: PortalFlow }) =>
      openBillingSession('/billing/portal-session', { flow }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: accountKeys.subscription }),
  });
}
