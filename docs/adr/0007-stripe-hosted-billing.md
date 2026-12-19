# 0007. Bill through Stripe-hosted pages

- Status: Proposed (the payment provider is not final; this is the simplest option to build against)
- Date: 2026-12-18

## Context

The Subscription & usage screen needs plan changes, payment-method updates, cancellation, invoices and promo codes. Handling card data in our own UI would bring PCI scope and a lot of security-sensitive work.

## Decision

- **No card data in our app and no Stripe.js.** Use Stripe Checkout for purchases and plan changes, and the Stripe Customer Portal for payment methods, cancellation and invoices.
- Flow: the frontend calls FastAPI (`POST /billing/checkout-session` with a plan id, or `POST /billing/portal-session`), receives `{ url }`, checks that the URL is on an allowed Stripe origin (`https://checkout.stripe.com`, `https://billing.stripe.com`), and navigates there. Stripe redirects back to `/plan?checkout=success|cancelled` (Checkout) or `/plan?portal=returned` (Portal).
- **The backend is the source of truth:** prices and plans come from `GET /billing/plans`, and entitlements change only from Stripe webhooks handled by FastAPI, never from the return URL.
- Mocks: the handlers return a local URL that simulates the hosted page, so the full flow works offline.
- "Redeem a code" uses Checkout's promotion-code field.

## Alternatives considered

- **Stripe Elements embedded in our UI:** more control over look and feel, but it adds Stripe.js, CSP entries and more PCI work.
- **Paddle / Lemon Squeezy (merchant of record):** they handle VAT/sales tax for us, which is worth reconsidering before launch. With redirect-based checkout the frontend barely changes if we switch.

## Consequences

- The billing UI is small: buttons that create a session and redirect.
- A change of provider touches only the backend and the allowed-origin list.
- Built with the Subscription screen: the origin allow-list (`features/account/api/queries.ts`), the return-state banner, and the CSP note in `docs/security.md`.
