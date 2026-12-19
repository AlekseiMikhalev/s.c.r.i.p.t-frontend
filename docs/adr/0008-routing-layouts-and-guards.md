# 0008. Route tree: layout routes, lazy feature routes and loader guards

- Status: Accepted
- Date: 2026-12-18

## Context

The 19 screens fall into a few layout families (app shell, learner hub with tabs, immersive episode, focused onboarding). Some need a session, some a finished onboarding, and some a paid plan. The episode screens are heavy (video, audio) and shouldn't slow down Home.

## Decision

- **The composition root owns the tree.** `src/app/router.tsx` builds it with `createRoutes(queryClient)`. Each feature exports its route objects from `index.ts`, and `app/` places them under layout routes (`app/layouts/`), so screens never decide their own chrome.
- **Route-level code splitting:** feature routes use React Router's `lazy`, so each feature is its own chunk.
- **Guards are loaders on pathless layout routes:** `requireSession` today; `requireOnboarded` and `requireEntitlement` when those screens arrive. A guard redirects; it never renders. Guests go to `/signin?next=<path>`, and sign-in only follows `next` when it is a same-origin relative path (open-redirect protection).
- **Loaders prime the query cache, components read it** (ADR 0004). This avoids request waterfalls when navigating.
- **Errors:** one `errorElement` at the root (`RouteError`), plus per-layout error elements once layouts exist, so a broken panel doesn't blank the whole app.
- **The router is created after bootstrap** (`createAppRouter` in `main.tsx`), because a data router runs the current URL's loaders as soon as it is created. Creating it at import time sent the first request before the mock API was ready.
- **Target URLs:** `/`, `/signin`, `/onboarding/{profile,voice}`, `/home`, `/explore`, `/shows/:showId`, `/shows/:showId/episodes/:episodeId/{character,briefing,watch,practice,decide,recap}`, `/learn/{vocabulary,progress}`, `/account/{profile,settings,subscription}`, `/activity`. Shareable state (filters, tabs, steps) lives in the URL.

## Alternatives considered

- **Guards as wrapper components:** they render, then redirect (a flash of content), and they can't block a loader's data fetching.
- **File-based routing (React Router framework mode):** more convention and tooling than an SPA of this size needs; still possible later (ADR 0002).

## Consequences

- Moving a screen out of the mockup viewer means: add its feature's routes to the tree, and remove its path from the viewer's manifest.
- Guard and loader logic is tested through the real route tree (`renderApp` in `src/test/render.tsx`).
