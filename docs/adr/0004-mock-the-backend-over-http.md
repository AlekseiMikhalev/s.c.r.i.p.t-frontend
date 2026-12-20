# 0004. Mock the backend over HTTP with MSW, zod contracts and TanStack Query

- Status: Accepted
- Date: 2026-12-18

## Context

All 19 screens need data, but the FastAPI backend doesn't exist yet. Mock data hidden behind per-feature fixture functions would make every screen depend on code paths that production never runs, and switching to the real API would mean rewriting every data call. Several screens also change data without navigating (save a word, rate a card, record a speaking turn, confirm a choice), so the app needs caching, deduplication and optimistic updates.

## Decision

- **Mock at the network layer with MSW.** The mock backend lives in `src/mocks/`: JSON fixtures in `data/`, an in-memory `db.ts` seeded from them (so mutations persist for a session), and one handler module per backend domain in `handlers/`. It is a stand-in for the backend, which is why it sits outside the features. The same handlers run in the browser (service worker, mock dev server and `--mode mock` builds), in Vitest (`msw/node`) and in Playwright.
- **One HTTP client:** `src/shared/api/http.ts` (`apiRequest`). ESLint bans `fetch` everywhere else.
- **zod schemas are the contract.** Each feature declares its response schemas in `api/schemas.ts`, and its TypeScript types are inferred from them. Every response is validated; a mismatch throws `ApiContractError`. `src/mocks/contracts.test.ts` parses every fixture with its schema, so mocks can't drift from the types. Once FastAPI publishes its OpenAPI spec, the schemas are checked against it (or generated from it).
- **TanStack Query owns server state.** Each feature exports `queryOptions` from `api/queries.ts`. Route loaders prime the cache with `queryClient.query(...)`, and components read it with `useQuery`/`useSuspenseQuery`. Server data is never copied into component state.
- **Build modes:** `npm run dev` proxies `/api` to FastAPI; `npm run dev:mock` serves the mock (changed 2026-12-20: the backend now exists). `npm run build` never contains mocks, which `npm run check:no-mocks` enforces in CI. `npm run build:mock` (output `dist-mock/`) is the optimised build that e2e tests run against.

## Alternatives considered

- **Typed fixture functions per feature (the previous convention):** simplest, but the real fetch/error/cache paths would stay untested until the backend arrives, and swapping would touch every feature.
- **A local fake server (json-server, a FastAPI stub):** another process to run in dev and CI, and no reuse in unit tests.
- **React Router loaders/actions only, without TanStack Query:** fine for navigation-driven data, weak for the many in-place mutations and shared data (session, plan) used across screens.
- **Valibot or `zod/mini` instead of zod:** smaller (zod is the biggest of the three additions), but less readable schemas. Revisit if the bundle budget gets tight.

## Consequences

- Switching to the real backend is configuration (the dev proxy or `VITE_API_BASE_URL`) rather than code.
- Error, empty, 401/402/403 and slow states can be produced in any test with `server.use(...)`.
- New runtime dependencies (all MIT, actively maintained): `@tanstack/react-query`, `zod`. MSW is dev-only. Together they add about 50 kB gzipped to the production bundle, with i18next (ADR 0006).
- Every new endpoint needs a schema, a handler, a fixture and a contract-test case.
