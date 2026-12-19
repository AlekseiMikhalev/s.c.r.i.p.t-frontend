import type { Money } from '../api/schemas';

/** Formats an amount in minor units, e.g. 999 USD → "$9.99". Whole amounts drop the decimals. */
export function formatMoney({ amount, currency }: Money, locale: string): string {
  const major = amount / 100;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
  }).format(major);
}

export type BillingReturn = 'checkoutSuccess' | 'checkoutCancelled' | 'portal';

/** What Stripe's redirect back to `/plan` says happened (`?checkout=` or `?portal=`). */
export function billingReturn(params: URLSearchParams): BillingReturn | null {
  const checkout = params.get('checkout');
  if (checkout === 'success') return 'checkoutSuccess';
  if (checkout === 'cancelled') return 'checkoutCancelled';
  if (params.has('portal')) return 'portal';
  return null;
}

/** Formats an ISO date (`2027-01-28`) without shifting it across time zones. */
export function formatDate(isoDate: string, locale: string): string {
  const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}
