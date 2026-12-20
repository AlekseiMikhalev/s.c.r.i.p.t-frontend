# S.C.R.I.P.T. Learner Studio — frontend

Learner-facing web app for S.C.R.I.P.T., an interactive cinematic language-learning product: learners step into a drama series, talk with characters by voice and make story decisions in Spanish.

**Current phase:** all 19 approved screens are built as production React UI, connected to the FastAPI backend, with an MSW mock for tests (HTTP client, TanStack Query, i18n, session guards). The mockups stay available at `/mockups/*` in dev and mock builds (`src/features/mockup-viewer`) as the visual reference. The backend lives in `../script-learner-studio-backend`; the contracts are the zod schemas in each feature's `api/schemas.ts`.

## Commands

| Task                               | Command                                                                            |
| ---------------------------------- | ---------------------------------------------------------------------------------- |
| Dev server (http://127.0.0.1:5173) | `npm run dev` (proxies `/api` to FastAPI on :8000) · `npm run dev:mock` (mock API) |
| Build with the mock API (for e2e)  | `npm run build:mock` / `npm run preview:mock`                                      |
| Full quality gate (CI parity)      | `npm run verify`                                                                   |
| Unit tests / watch                 | `npm test` / `npm run test:watch`                                                  |
| E2E (Playwright + axe)             | `npm run test:e2e`                                                                 |
| Lint / fix                         | `npm run lint` / `npm run lint:fix`                                                |
| Types                              | `npm run typecheck`                                                                |
| Unused files, exports, deps        | `npm run knip`                                                                     |

Requires **Node `^22.22.2` or `>=24.15`** (`.nvmrc` is 24). On older Node 22, Vitest workers crash inside undici (jsdom dependency) with `reading 'bind'`. Upgrade Node; don't change code.

## Stack

React 19 · TypeScript 6 (strict, `noUncheckedIndexedAccess`) · Vite 8 · React Router 8 (data router, import from `react-router`) · TanStack Query 5 · zod 4 · i18next (en, ru) · MSW 3 (mock backend) · CSS Modules + design tokens · lucide-react · Vitest 5 + Testing Library + jsdom · Playwright + axe-core · ESLint 9 (type-aware, jsx-a11y strict) · Prettier · knip · lefthook. Rationale lives in `docs/adr/`.

Version pins that look stale are deliberate: TypeScript is held at 6.0 (typescript-eslint supports `<6.1`), and ESLint at 9 (jsx-a11y has no v10 support yet). Dependabot ignores those majors.

## Layout

```
src/
  main.tsx              entry: mounts <App/>, imports global CSS
  app/                  composition root: App, router, guards, query client, route error
  features/<name>/      one folder per product capability; public API = index.ts
                        (api/ schemas+queries, model/ pure logic, ui/ components)
  shared/api/           apiRequest: the only HTTP client (FastAPI conventions)
  shared/i18n/          i18next setup, locale detection, LocaleSwitcher
  shared/ui|lib/        (create on first real reuse) cross-feature building blocks
  locales/<lng>/        UI copy, one JSON namespace per feature (en is the source)
  mocks/                MSW mock backend: data/*.json, db.ts, handlers/ (dev + tests only)
  styles/               tokens.css (design tokens) + global.css (reset, base)
  test/                 test setup and helpers (renderWithRouter)
e2e/                    Playwright specs
docs/                   architecture.md, security.md, adr/
public/images/mockups/  the 19 approved designs (visual source of truth)
```

## Rules

- **Boundaries:** import a feature only via `@/features/<name>`, never its internals. `shared/` must not import features. Use the `@/` alias rather than `../../` (ESLint enforces both).
- **Styling:** CSS Modules co-located with the component, colours and fonts via `var(--token)` from `src/styles/tokens.css`. No new global CSS and no inline styles except dynamic values set as custom properties.
- **Components:** function components, named exports, one component per file, typed props. Derive state instead of syncing it. Effects need cleanups. Watch for stale closures in listeners (see `MockupViewer.tsx` for the navigation race this already caused).
- **Accessibility is a requirement:** semantic HTML, labelled controls, keyboard operable, visible focus, reduced-motion support. New user journeys get an axe-checked e2e test.
- **Tests:** query by role and accessible name. Every behaviour change ships with a test that would fail without it. Coverage thresholds (80/80/75/80) only go up.
- **Data:** no hard-coded content in JSX. Mock data lives in typed fixture functions per feature so it can later be swapped for API clients.
- **Dependencies:** a new runtime dependency needs a justification (size, maintenance, licence) in the PR. A new pattern or library needs an ADR (`write-adr` skill).
- **Commits:** Conventional Commits (`feat(player): …`), enforced by a lefthook `commit-msg` hook. Branch off `main`; PRs must pass CI.

## Workflow for agents

1. For screen work, read the mockup image first; for anything else, read the relevant ADRs.
2. Make the change with tests.
3. Run the `verify` skill before claiming done; run `frontend-review` before opening a PR.
4. Report what was verified and what wasn't. Never claim a check passed without running it.
