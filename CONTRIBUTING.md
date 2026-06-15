# Contributing to Learn v2

Thanks for helping improve Learn v2. This project is a local-first React/Vite PWA for study workflows, SAT prep, and college application tracking.

## Development Setup

Requirements:

- Node.js 20 or newer (Node 22 recommended)
- npm

```bash
git clone https://github.com/vibezz6/learnv2.git
cd learnv2
npm install
npm run dev
```

Open http://127.0.0.1:8080.

## Quality Gate

Before opening a pull request, run:

```bash
npm run doctor
```

On a stripped public tree (or after `node scripts/sync-public-repo.mjs --dry-run`), also run:

```bash
npm run doctor:public
```

This skips SAT coverage and full-profile-only checks while still linting, testing, and building the public profile.

For UI, routing, backup, SAT, college, or PWA changes, also run:

```bash
npm run test:e2e
npm run test:e2e:public   # when touching buildFeatures or public-profile gates
npm run test:e2e:all
```

## Two-build matrix

Learn v2 ships two browser profiles controlled by `VITE_APP_PROFILE` (see [`src/lib/buildFeatures.ts`](src/lib/buildFeatures.ts)).

| Command | Profile | What it validates |
| --- | --- | --- |
| `npm run dev` | full (default) | All subjects, SAT, college/campus |
| `npm run build` | full | Production bundle with SAT + college surfaces |
| `npm run build:public` | `public` | Foundation subjects only; SAT/college routes redirect |
| `npm run test` | full | Unit/integration tests (Vitest) |
| `npm run test:e2e` | full | Playwright against full build (`*.spec.ts`, excludes `*.public.spec.ts`) |
| `npm run test:e2e:public` | public | Playwright against public build (`*.public.spec.ts` only) |
| `npm run test:e2e:all` | both | Full + public e2e (CI parity) |
| `npm run doctor` | both | lint, test, curriculum lint, SAT coverage, `build`, `build:public` |
| `npm run doctor:public` | public | Same gate for stripped OSS tree — no SAT coverage, no full-only e2e |

Set `VITE_APP_PROFILE=public` in `.env.local` to develop the OSS profile locally. The public repo sync script strips dormant SAT curriculum and full-profile e2e from the learnv2-public worktree only — private `main` keeps all sources.

## Pull Request Expectations

- Keep changes scoped and easy to review.
- Do not add a backend, accounts, sync, or paid services without prior discussion.
- Do not commit real user backups, `.env.local`, API keys, screenshots containing personal data, or local machine paths.
- Preserve local-first behavior: the app should work without accounts and without an OpenRouter key.
- Add or update tests for behavior changes.
- Use existing UI primitives from `src/components/ui` where possible.

## Curriculum Contributions

Curriculum lives under `src/curriculum/data`. SAT Prep is maintained directly in this repo. When editing curriculum:

- Run `npm run curriculum:lint`.
- Keep examples original; do not copy proprietary SAT, College Board, Khan Academy, or Bluebook question text.
- Prefer small, targeted additions over bulk generated content.

## Security and Privacy

Read [SECURITY.md](SECURITY.md) and [docs/PRIVACY.md](docs/PRIVACY.md) before working on storage, backup, analytics, or AI features.
