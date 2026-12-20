# S.C.R.I.P.T. Learner Studio

Frontend for S.C.R.I.P.T., where you live the story and speak Spanish. Learners step into a cinematic drama, talk to characters by voice and shape the narrative while they learn.

> **Status:** the 19 approved screen designs are browsable as pixel-faithful mockups. Production UI is being rebuilt screen by screen. See [docs/architecture.md](docs/architecture.md).

## Getting started

Requires Node `^22.22.2` or `>=24.15` (`nvm use` / `n auto` reads `.nvmrc`).

```bash
npm install        # also installs git hooks (lefthook)
npm run dev        # http://127.0.0.1:5173, needs the backend on :8000 (dev:mock runs without it)
```

## Scripts

| Script                              | What it does                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run dev`                       | Vite dev server, proxying `/api` to the backend; `dev:mock` uses the mock API               |
| `npm run build` / `npm run preview` | Type-check + production build / serve it                                                    |
| `npm run verify`                    | Everything CI checks except e2e: format, lint, types, knip, unit tests with coverage, build |
| `npm test` / `npm run test:watch`   | Vitest unit and component tests                                                             |
| `npm run test:coverage`             | Unit tests with coverage thresholds                                                         |
| `npm run test:e2e`                  | Playwright (desktop + mobile Chromium) with axe accessibility checks                        |
| `npm run lint` / `npm run format`   | ESLint / Prettier                                                                           |
| `npm run knip`                      | Unused files, exports and dependencies                                                      |

First Playwright run: `npx playwright install chromium`.

## Screens

Use the bottom screen selector, the previous/next arrows or the ←/→ keys.

|   # | Screen                   | Route           |
| --: | ------------------------ | --------------- |
|  01 | Welcome                  | `/`             |
|  02 | Sign in                  | `/signin`       |
|  03 | Language profile         | `/onboarding`   |
|  04 | Voice assessment         | `/voice`        |
|  05 | Home                     | `/home`         |
|  06 | Explore catalog          | `/explore`      |
|  07 | Show details             | `/show`         |
|  08 | Character selection      | `/character`    |
|  09 | Episode briefing         | `/briefing`     |
|  10 | Cinematic player         | `/player`       |
|  11 | Interactive conversation | `/conversation` |
|  12 | Learning assistance      | `/assist`       |
|  13 | Narrative decision       | `/decision`     |
|  14 | Episode recap            | `/recap`        |
|  15 | Vocabulary review        | `/vocabulary`   |
|  16 | Learning progress        | `/progress`     |
|  17 | Profile & settings       | `/profile`      |
|  18 | Subscription & usage     | `/plan`         |
|  19 | Notifications & activity | `/activity`     |

## Contributing

- Branch from `main` and open a PR. CI must be green (lint, types, unit, build, e2e, CodeQL, dependency review).
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), checked by a git hook.
- Conventions: [CLAUDE.md](CLAUDE.md). Architecture decisions: [docs/adr](docs/adr/README.md).

### Working with Claude Code

The repo ships a Claude Code harness in `.claude/`:

- **Skills:** `implement-screen` (mockup → production React), `verify` (full gate), `frontend-review` (senior review checklist), `write-adr`.
- **Hook:** Prettier runs on every file Claude edits.
- **Permissions:** project checks are pre-approved; `.env` files are not readable.
