# Session handoff — public slim app (June 2026)

Use this when starting a new Cursor chat on Learn v2. Copy the **New session prompt** at the bottom if helpful.

## What we shipped (v2.12.2 → v2.12.4)

### Public app profile (`VITE_APP_PROFILE=public`)

- **`src/lib/buildFeatures.ts`** — `appProfile`, `includeSat`, `includeCollege`, `isSubjectAllowed()`, `isTrackAllowed()`.
- **`vercel.json`** — sets `VITE_APP_PROFILE=public` for the public Vercel deploy.
- **Catalog** — manifest filtered in `loader.ts`; `tracks.ts` exposes foundation track only on public.
- **Nav/routes** — SAT and college removed from nav; `/campus/*`, `/lab/*`, `/tools/*` redirect when `!includeCollege`.
- **UI gates** — StatusBar, MobileStudyStrip, TodayMinimumStrip, Dashboard, Stats, CommandPalette, todayPriority, weekPlan, Settings, Onboarding, TodayEmptyFocus, WeekPlanCard, studyRecommendations, reminders.

### Public catalog scope

- **Subjects:** math, cs, probability only.
- **Tracks:** Math & foundations + Explore on my own.
- **Excluded at runtime:** SAT prep, college admissions, SAT R&W “letters” content.

### Privacy scrub (v2.12.4)

- Removed machine-specific paths from `docs/dag-runner-log-instructions.md`.
- README tagline updated for public math/foundations positioning.
- GitHub **learnv2-public** description updated.

## Repos and branches

| Repo | Remote | Branch | Latest (as of this session) |
|------|--------|--------|-----------------------------|
| Private | `origin` → vibezz6/learnv2 | `main` | v2.12.4 (`7925a9d`) |
| Private | `origin` | `cursor/public-slim-app` | Squashed single commit (`b4494bb`) — same code as main’s last 3 commits |
| Public | `public` → vibezz6/learnv2-public | `main` | v2.12.4 via PR #14 (`557522e`) |

**Deploy:** Public site uses `VITE_APP_PROFILE=public` on Vercel (learnv2-public).

## Security audit (public repo)

Scanned `public/main` and branch trees before push:

- No real API keys in git (only `.env.example` placeholders).
- No `.env.local` in history (gitignored).
- No `clawbot`, `agent.env`, or `/Users/...` paths in current public tree.
- Commit authors use GitHub noreply emails only.

**Local only (not on GitHub):** `.env.local` may contain a real OpenRouter key — rotate at openrouter.ai if desired.

**Note:** SAT/college source and `sat-prep.json` remain in the public git tree but are **inactive** when `VITE_APP_PROFILE=public`. Optional future work: strip those files from learnv2-public only to shrink the repo.

## Tests added

- `navigation.public.test.ts`
- `studyRecommendations.public.test.ts`

Run: `npm run doctor` (or project’s usual test/lint script).

## Git conventions used this session

- Commits under **vibezz6** only (no Cursor co-author):  
  `git -c core.hooksPath=/dev/null commit ...` when hooks inject co-author lines.
- Public changes: branch → PR on learnv2-public → merge (branch protection on `main`).

## Not committed (intentionally)

- `.cursor/.cursor.bak/`
- `.cursor/debug-6896ac.log`
- `.env.local`

## Optional follow-ups

- ~~Delete stale `sync/*` branches on learnv2-public.~~ Documented below (B226).
- ~~Remove dormant SAT/college assets from public repo only.~~ Done in B217–B218 via `scripts/public-strip-paths.txt` — see [docs/public-asset-strip.md](public-asset-strip.md).
- ~~Run `gitleaks` / `trufflehog` in CI for ongoing secret scanning.~~ Done in B178–B179 (v2.16.0).

## Stale `sync/*` branch cleanup (learnv2-public)

After merging a `sync/public-v*` PR into **learnv2-public** `main`, delete old sync branches so the remote stays tidy.

**GitHub CLI:**

```bash
gh api repos/vibezz6/learnv2-public/branches --paginate -q '.[].name' | grep '^sync/'
# review list, then delete stale branches:
gh api -X DELETE repos/vibezz6/learnv2-public/git/refs/heads/sync/public-v2.16.0
```

**GitHub UI:** Repository → Branches → filter `sync/` → delete merged branches.

Keep only the open sync branch (if any) and `main`.

## Syncing to learnv2-public

After a release on private `main`:

```bash
node scripts/sync-public-repo.mjs --dry-run   # preview branch name
node scripts/sync-public-repo.mjs             # push sync/YYYY-MM-DD to public remote
```

Open a PR on **vibezz6/learnv2-public**: `sync/YYYY-MM-DD` → `main`. Vercel sets `VITE_APP_PROFILE=public` automatically.

## New session prompt (copy/paste)

```
I'm continuing work on Learn v2 (local-first study PWA, React/Vite/TS).

Read first:
- docs/session-handoff-public-slim-2026-06.md
- README.md, package.json version
- src/lib/buildFeatures.ts (public vs private profile)

Context:
- Private full app: vibezz6/learnv2 (SAT, college, all subjects).
- Public deploy: vibezz6/learnv2-public with VITE_APP_PROFILE=public — math/cs/probability + foundations only.
- Current version: v2.12.4 on main (both repos synced for this work).

I want to work on: [describe your next task here]

Constraints:
- Local-first, no backend unless there's a strong reason.
- Public repo is visible — no secrets, no personal paths in commits.
- Match existing code style; minimal scoped diffs.
```
