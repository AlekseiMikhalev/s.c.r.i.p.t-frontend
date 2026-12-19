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

Features: `auth` (welcome/sign-in), `onboarding`, `catalog` (home/explore/show), `episode` (character/briefing/player/practice/decision/recap), `learning` (vocabulary/progress), `account` (profile/subscription), `activity` (notifications), and `mockup-viewer` (the design reference at `/mockups/*`, dev and mock builds only).

## Feature module anatomy

```
features/<name>/
  index.ts      public API: route objects and the few types others need
  routes.tsx    lazy route objects with loaders
  api/          schemas.ts (zod contract), queries.ts (queryOptions, mutations)
  model/        pure domain logic and reducers, no React
  ui/           components + co-located .module.css
```

Shared pieces: route URLs in `shared/lib/paths.ts` (features link to each other without importing each other), UI primitives in `shared/ui/` (Button/ButtonLink, Badge, Backdrop, Tabs, TextField, FeatureList, BrandLink), formatting in `shared/lib/format.ts`, redirect checks in `shared/lib/safeRedirect.ts`, and microphone/audio playback in `shared/media/`. The app shell (header, navigation, account menu) lives in `app/layouts/`.

The approved designs stay available at `/mockups/*` in dev and mock builds for side-by-side comparison. Screens not rebuilt yet are served by the viewer at their product path.

The mock backend (`src/mocks/`) mirrors the future FastAPI service: JSON fixtures, an in-memory db and one handler module per backend domain. UI copy lives in `src/locales/<locale>/<namespace>.json`.

Route guards (`app/guards.ts`): `redirectIfSignedIn` on Welcome and Sign in, `requireSession` on onboarding, and `requireOnboarded` on the app itself, so new accounts always pass through setup (or skip it explicitly).

## Deliberate differences from the mockups

- **Welcome:** no Home/Explore/Progress navigation for guests (every target needs an account), and no scroll chevron (there is nothing below the fold yet). "Watch 2-minute demo" appears only when the API provides a video URL.
- **Onboarding:** step 2 is labelled "Voice assessment" in both mockups' stepper positions. A third step, Preferences (interests, daily minutes), has no mockup and reuses the step layout. The voice assessment can be answered by typing, so it works without a microphone.
- **Episode journey:** Watch, Practice, Decide and Recap are full-screen routes outside the app shell, linked by a journey stepper (Watch · Practice · Choose · Recap) that the mockups show only on some screens. The player adds "Skip to practice" and a finished overlay; Learning support (mockup 12) is a panel inside Practice, not a separate screen.
- **Mock episode:** the mock backend serves one scripted episode (La Nueva Vida S1E2) for every episode id, with the chosen character substituted into the text. Without a `videoUrl` the player runs a simulated clock over the poster, so subtitles, seeking and word lookup work before real video exists.
- **Vocabulary and Progress:** rendered inside the app shell, without the mockups' "My Spanish" sub-navigation: the shell already links My Learning and Progress, and Overview and Grammar have no designs yet. "My word lists" is "Saved words" (words saved from the player's word card). The flashcard asks first and reveals the meaning on "Show answer" before the ratings appear (the mockup shows the revealed state). The spaced-repetition schedule is owned by the backend; the mock uses whole days and a simplified interval rule.
- **Account screens:** Profile, Subscription and Activity share a section nav (Profile · Subscription · Activity) inside the app shell; the mockups' Settings and Help tabs have no designs. Profile's Devices, Privacy, Learning style, Downloads and About rows are replaced by what exists today: the account email, links to Subscription and Activity, and Sign out. "My goals" and "My plan" reopen the onboarding steps. Subscription leaves "View invoices" and "Redeem a code" to Stripe: the Customer Portal shows invoices, and promotion codes are entered at Checkout. Usage bars appear only when the plan has limits.
- **Imagery:** Welcome, Sign in and onboarding reuse the Home hero photo until dedicated art exists; Alba's portrait is cropped from the voice-assessment mockup.

## State

| Kind                                      | Where                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| Server data                               | TanStack Query, primed by route loaders. Never copied into component state   |
| Shareable UI state (filters, tabs, steps) | URL                                                                          |
| Local UI state                            | `useState` / `useReducer`                                                    |
| Multi-step flows (episode)                | One route per step; completed steps and playback position live on the server |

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

- **Media:** video streaming format and player library for the cinematic player; audio capture and streaming for voice conversation.
- **Payment provider:** Stripe is the working assumption ([0007](adr/0007-stripe-hosted-billing.md)); a merchant of record is still an option.
- **Hosting & environments:** where previews and production deploy, and who sets the headers in [security.md](security.md).
