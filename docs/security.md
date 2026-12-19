# Frontend security

The backend enforces authentication, authorisation, entitlements and rate limits. The frontend's job is to avoid opening holes and to keep the backend's model intact. Decisions: [ADR 0005](adr/0005-fastapi-backend-contract-and-cookie-sessions.md) (sessions, CSRF), [ADR 0007](adr/0007-stripe-hosted-billing.md) (payments).

## Rules in code (enforced where possible)

| Rule                                                                                                             | Enforcement                                                                      |
| ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Network access only through `apiRequest` (CSRF header, timeout, typed errors, response validation)               | ESLint `no-restricted-globals: fetch`                                            |
| No raw HTML (`dangerouslySetInnerHTML`); highlighted subtitles and rich text are rendered from structured tokens | ESLint `no-restricted-syntax`                                                    |
| Every API response is validated with zod before use                                                              | `apiRequest` signature                                                           |
| No tokens or secrets in the browser: sessions are `HttpOnly` cookies; `VITE_*` variables are public              | Review; env schema in `shared/config/env.ts`                                     |
| Redirect targets from URLs (`?next=`) must be same-origin relative paths                                         | `shared/lib/safeRedirect.ts` + tests; sign-in and route guards use it            |
| Route params and search params are parsed with zod, not trusted                                                  | Review                                                                           |
| The mock backend never ships in production                                                                       | `npm run check:no-mocks` in CI                                                   |
| External redirects (OAuth, billing) only to allow-listed origins                                                 | `isAllowedExternalUrl`; OAuth and billing sessions refuse other origins (tested) |
| Microphone access only after a user action; tracks stopped on unmount; recording is always visible               | `shared/media/useMicrophone.ts` + tests                                          |
| Sign-in errors never reveal whether an account exists; password reset always "succeeds"                          | `formErrorCode` + auth tests                                                     |
| No personal data in logs or error reports                                                                        | `ApiContractError` reports the shape mismatch only; error reporting must scrub   |

## HTTP headers for the hosting layer

Apply these to the production origin (reverse proxy or CDN). Dev and preview servers don't send them.

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self';
  style-src 'self';
  img-src 'self' data: https://<media-cdn>;
  media-src 'self' blob: https://<media-cdn>;
  font-src 'self';
  connect-src 'self';
  worker-src 'self';
  frame-ancestors 'none';
  form-action 'self';
  base-uri 'none';
  object-src 'none';
  upgrade-insecure-requests
Permissions-Policy: microphone=(self), camera=(), geolocation=(), payment=()
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
Referrer-Policy: strict-origin-when-cross-origin
X-Content-Type-Options: nosniff
Cross-Origin-Opener-Policy: same-origin
```

Notes:

- Billing leaves the app by top-level navigation (`location.assign`) to Stripe Checkout or the Customer Portal, not by form submission, so `form-action 'self'` stays as is and no Stripe origin is needed in `script-src`, `frame-src` or `connect-src`. The billing return (`/plan?checkout=success`) only shows a banner and refetches; entitlements change from Stripe webhooks on the backend.

- `style-src 'self'` works because styles are CSS Modules files. React applies the `style` prop (used only for dynamic custom properties) through the CSSOM, which `style-src` doesn't restrict; only `<style>` elements and `style` attributes in markup are blocked.
- Media is served through short-lived signed URLs from the API; `<media-cdn>` is the only external origin.
- Keep `index.html` free of inline scripts so `script-src 'self'` holds.

## Supply chain

CodeQL, Dependabot and dependency review run in CI. A new runtime dependency needs a justification in the PR (size, maintenance, licence) and, if it introduces a pattern, an ADR.
