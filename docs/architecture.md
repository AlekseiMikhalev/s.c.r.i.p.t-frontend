# Architecture

## Product shape

The learner journey across the 19 approved screens:

1. **Onboarding:** Welcome → Sign in → Language profile → Voice assessment
2. **Discovery:** Home → Explore → Show details
3. **Episode loop:** Character selection → Briefing → Cinematic player ⇄ Interactive conversation ⇄ Learning assistance → Narrative decision → Recap
4. **Retention:** Vocabulary review → Learning progress → Notifications & activity
5. **Account:** Profile & settings → Subscription & usage

Two layout families come out of this:

- **App shell:** sidebar/topbar for dashboard-like screens (Home, Explore, Progress, Vocabulary, Profile, Plan, Activity).
- **Immersive:** full-bleed, distraction-free screens (Player, Conversation, Assist, Decision, and the onboarding flows).

Both will be layout routes in the router, so screens don't decide their own chrome.

## Module structure

```
app/  ──▶  features/*  ──▶  shared/*  ──▶  styles/tokens
```

Dependencies only point right. Features don't import each other's internals, only their `index.ts`. Cross-feature composition happens in `app/` (routes, layouts, providers).

Planned features, created as screens are built: `onboarding`, `catalog` (home/explore/show), `episode` (briefing/player/conversation/assist/decision/recap), `vocabulary`, `progress`, `account` (profile/plan), `activity`, and the temporary `mockup-viewer`.

## Feature module anatomy

```
features/<name>/
  index.ts      public API: route objects and the few types others need
  routes.tsx    lazy route objects with loaders
  api/          schemas.ts (zod contract), queries.ts (queryOptions, mutations)
  model/        pure domain logic and reducers, no React
  ui/           components + co-located .module.css
```

The mock backend (`src/mocks/`) mirrors the future FastAPI service: JSON fixtures, an in-memory db and one handler module per backend domain. UI copy lives in `src/locales/<locale>/<namespace>.json`.

## State

| Kind                                      | Where                                                                      |
| ----------------------------------------- | -------------------------------------------------------------------------- |
| Server data                               | TanStack Query, primed by route loaders. Never copied into component state |
| Shareable UI state (filters, tabs, steps) | URL                                                                        |
| Local UI state                            | `useState` / `useReducer`                                                  |
| Multi-step flows (episode)                | Feature reducer + server checkpoints                                       |

No global client store.

## Cross-cutting concerns

| Concern       | Decision                                                                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Routing       | Data router built in `app/`, layout routes, lazy feature routes, loader guards ([0008](adr/0008-routing-layouts-and-guards.md))                                  |
| Data          | `apiRequest` + zod contracts + TanStack Query; MSW mock backend until FastAPI exists ([0004](adr/0004-mock-the-backend-over-http.md))                            |
| Auth          | Same-origin FastAPI, `HttpOnly` session cookie, double-submit CSRF ([0005](adr/0005-fastapi-backend-contract-and-cookie-sessions.md))                            |
| i18n          | i18next, English + Russian, typed keys, lazy catalogs, content language kept separate ([0006](adr/0006-localise-the-ui-with-i18next.md))                         |
| Billing       | Stripe Checkout and Customer Portal redirects, proposed ([0007](adr/0007-stripe-hosted-billing.md))                                                              |
| Security      | [security.md](security.md)                                                                                                                                       |
| Styling       | CSS Modules + tokens; shared primitives in `shared/ui` on second use                                                                                             |
| Testing       | Vitest/RTL against the MSW mock backend, Playwright e2e + axe on 2 viewports against the mock build; visual regression against the mockups once screens are real |
| Quality gates | Prettier, type-aware ESLint, tsc, knip, coverage thresholds, no-mocks-in-production check, CodeQL, dependency review; bundle budget once real screens land       |

## Open decisions

These need an ADR before the work that depends on them:

- **Fonts:** the design uses DM Sans and Playfair Display, which are not yet loaded. Self-host them (privacy, performance) or use a CDN.
- **Media:** video streaming format and player library for the cinematic player; audio capture and streaming for voice conversation.
- **Payment provider:** Stripe is the working assumption ([0007](adr/0007-stripe-hosted-billing.md)); a merchant of record is still an option.
- **Hosting & environments:** where previews and production deploy, and who sets the headers in [security.md](security.md).
