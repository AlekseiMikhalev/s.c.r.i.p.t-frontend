---
name: implement-screen
description: Rebuild one of the 19 approved S.C.R.I.P.T. mockups (public/images/mockups/*.webp) as production React UI in its own feature module, with tests, accessibility and responsive layout. Use when asked to build, implement or "make real" a screen such as Home, Player or Sign in.
---

# Implement an approved screen

The approved mockups are the visual contract. A screen is done when it is a real, accessible, responsive React UI that matches the mockup, not when it looks right at one width.

## 1. Study the design

- Find the screen in `src/features/mockup-viewer/screenManifest.ts` (route, title, description) and open its WebP with the Read tool to look at it.
- List the regions (nav, hero, cards, panels), every interactive control and its states (hover, focus, active, disabled, loading, empty, error), and what each element needs from data.
- List the tokens it uses. Reuse `src/styles/tokens.css`; add a token only when the design really introduces a new one, and name it by role (`--color-surface-raised`), not by value.
- Name the shared pieces: anything also used by another approved screen goes to `src/shared/ui/`, everything else stays in the feature.

Before writing code, write this plan in a short message: the component tree, the data shape, the shared components and any new tokens.

## 2. Build

- Feature folder: `src/features/<feature>/` with an `index.ts` public API. Other code imports only `@/features/<feature>` (ESLint enforces this).
- One component per file, PascalCase, with a co-located `*.module.css`. No inline styles except for truly dynamic values (e.g. progress width) passed as CSS custom properties.
- Data (ADR 0004): define the response schema with zod in `<feature>/api/schemas.ts` (types are inferred from it), and `queryOptions` / mutations in `<feature>/api/queries.ts` calling `apiRequest`. Add the endpoint to the mock backend: a JSON fixture in `src/mocks/data/`, a handler in `src/mocks/handlers/<domain>.ts` following the FastAPI conventions in ADR 0005 (camelCase, `{detail}` errors), and a case in `src/mocks/contracts.test.ts`. The route loader primes the cache; components read it with `useQuery`/`useSuspenseQuery`. Don't hard-code content in JSX.
- Copy (ADR 0006): every user-facing string goes in `src/locales/{en,ru}/<feature>.json` (register the namespace in `src/shared/i18n/i18n.ts`). Target-language content comes from data and is rendered with `lang="es"` (or the content's language). Format dates and numbers with `Intl` and the UI locale.
- Security (docs/security.md): no `dangerouslySetInnerHTML`, parse route and search params with zod, and only follow same-origin relative redirects.
- Semantic HTML first: landmarks, headings in order, `<button>` for actions, `<a>`/`<Link>` for navigation. Every image gets meaningful `alt` text, or `alt=""` when decorative.
- Icons come from `lucide-react` with `aria-hidden`; icon-only buttons need `aria-label`.
- Responsive: check 360, 768, 1280 and 1440 widths. Prefer grid/flex and `clamp()` over many breakpoints.
- Motion goes behind `prefers-reduced-motion`.
- Route: add it in `src/app/router.tsx` and remove the screen from the mockup viewer's manifest, so each path has exactly one owner. If the viewer should keep the mockup for comparison, move it under `/mockups/<path>` instead.

## 3. Test

- Unit/component (Vitest + Testing Library, `renderApp` in `src/test/render.tsx`, which renders the real route tree against the MSW mock backend): rendering of key content, every interaction, and loading/empty/error/401/402 states (produce them with `server.use(...)`, not module mocks). Query by role and accessible name, never by class. Check at least one test in Russian.
- E2E (`e2e/<feature>.spec.ts`): the main user journey plus an axe scan of the page.
- Visual check: run `npm run dev`, take Playwright screenshots at desktop and mobile widths, and compare them with the mockup side by side. Report remaining differences explicitly.

## 4. Finish

Run the `verify` skill. In the summary, list what matches the mockup, what deliberately differs (and why) and what is still mocked.
