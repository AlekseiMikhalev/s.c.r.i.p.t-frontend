import { describe, expect, it } from 'vitest';
import { billingReturn, formatDate, formatMoney } from './billing';

describe('formatMoney', () => {
  it('formats minor units in the UI locale', () => {
    expect(formatMoney({ amount: 999, currency: 'USD' }, 'en')).toBe('$9.99');
    expect(formatMoney({ amount: 0, currency: 'USD' }, 'en')).toBe('$0');
    expect(formatMoney({ amount: 5999, currency: 'EUR' }, 'ru')).toBe('59,99\u00a0€');
  });
});

describe('billingReturn', () => {
  it('reads Stripe’s redirect back', () => {
    expect(billingReturn(new URLSearchParams('checkout=success'))).toBe('checkoutSuccess');
    expect(billingReturn(new URLSearchParams('checkout=cancelled'))).toBe('checkoutCancelled');
    expect(billingReturn(new URLSearchParams('portal=returned'))).toBe('portal');
    expect(billingReturn(new URLSearchParams('checkout=nope'))).toBeNull();
  });
});

describe('formatDate', () => {
  it('formats a calendar date without time-zone drift', () => {
    expect(formatDate('2027-01-28', 'en')).toBe('Jan 28, 2027');
  });
});
