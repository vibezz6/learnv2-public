# Agent plan — B233–B254 (§AC–§AE)

**Status: complete.** Version **v2.20.0**. All batches below are `[x]`.

## Agent instructions (read every session)

- Open this file + [BATCHES.md](../BATCHES.md) Current position
- Run `npm run doctor` before new work; fix failures first
- Implement batches in order unless a dependency note says otherwise
- After each batch: run its Verify line; only then mark `[x]` in THIS file
- Keep lint/test/build green between batches
- End of each session: update BATCHES.md (status, Current position, Session log), bump version if releasing an arc, commit; push only when user asks
- Do NOT implement items listed under "Explicitly out of scope"

## Snapshot at plan time

- Version: **2.20.0**
- Last batch done: **B254**
- Repos: learnv2 (private), learnv2-public (OSS, `VITE_APP_PROFILE=public`)
- Health: `npm run doctor` + `npm run test:e2e:all` (69 full + 10 public, 2 SW-register skipped locally)

## 9-day calendar

| Day | Arc | Deep sessions (batch IDs) | Shallow sessions | Release |
|-----|-----|---------------------------|------------------|---------|
| 1 | §AC | B233–B235 | `npm test -- crossTabSync storageErrors` | — |
| 2 | §AC | B236–B238 | backup round-trip smoke | — |
| 3 | §AC | B239–B241 | doctor + keyboard spot-check | v2.19.0 (folded into v2.20.0) |
| 4 | §AD | B242–B244 | `test:e2e` subset | — |
| 5 | §AD | B245–B247 | `test:e2e` subset | — |
| 6 | §AD | B248 | `test:e2e:all` | — |
| 7 | §AE | B249–B251 | `build:public` + sync dry-run | — |
| 8 | §AE | B252–B253 | `test:e2e:public` | — |
| 9 | §AE | B254 | merge public PR + branch cleanup | **v2.20.0** |

---

## Arc AC — Reliability breadth (B233–B241)

**Verify §AC:** `npm test -- crossTabSync storageErrors backupFormat` + `npm run test:e2e -- e2e/b234-ac e2e/b238-ac e2e/b240-ac`

- [x] **B233** — Cross-tab domain refresh for SAT/college/activity stores
  - Why: `crossTabSync` only rehydrated progress/preferences; SAT mistakes, colleges, and activity stayed stale in tab B.
  - Files: [src/lib/crossTabSync.ts](../src/lib/crossTabSync.ts), [src/lib/crossTabRehydrate.ts](../src/lib/crossTabRehydrate.ts), [src/lib/satSync.ts](../src/lib/satSync.ts), [src/features/sat/SatDrillQueueSection.tsx](../src/features/sat/SatDrillQueueSection.tsx)
  - Steps: on debounced storage event, broadcast admissions/SAT/activity/intent refresh signals; SAT drill queue listens for `SAT_DATA_UPDATED_EVENT`.
  - Verify: `npm test -- crossTabSync`

- [x] **B234** — E2E: tab B UI updates after tab A writes storage
  - Why: prior cross-tab e2e only asserted `localStorage` values, not rendered UI.
  - Files: [e2e/b234-ac.spec.ts](../e2e/b234-ac.spec.ts)
  - Steps: two contexts; tab A changes preference; tab B shows updated UI without manual reload.
  - Verify: `npm run test:e2e -- e2e/b234-ac.spec.ts`

- [x] **B235** — Unit tests for `storageErrors.ts`
  - Why: read-error logging and FIFO cap lacked automated coverage.
  - Files: [src/lib/storageErrors.ts](../src/lib/storageErrors.ts), [src/lib/storageErrors.test.ts](../src/lib/storageErrors.test.ts)
  - Steps: cover read failures, cap eviction, and sidecar shape.
  - Verify: `npm test -- storageErrors`

- [x] **B236** — Backup registry completeness
  - Why: every `backup: true` key must round-trip on export/import.
  - Files: [src/lib/storageRegistry.ts](../src/lib/storageRegistry.ts), [src/lib/backupFormat.test.ts](../src/lib/backupFormat.test.ts)
  - Steps: iterate registry keys; export then import; assert values preserved.
  - Verify: `npm test -- backupFormat`

- [x] **B237** — Dynamic quiz-progress prefix keys in import/export
  - Why: per-quiz keys (`quiz-progress:*`) were not included in managed backup set.
  - Files: [src/lib/backupFormat.ts](../src/lib/backupFormat.ts), [src/features/quiz/quizProgress.ts](../src/features/quiz/quizProgress.ts)
  - Steps: seed prefixed keys; assert export includes them and import restores.
  - Verify: `npm test -- backupFormat`

- [x] **B238** — E2E: admissions JSON import from Settings
  - Why: admissions import path is user-facing and error-prone.
  - Files: [e2e/b238-ac.spec.ts](../e2e/b238-ac.spec.ts), [src/features/settings/AdmissionsSettingsCard.tsx](../src/features/settings/AdmissionsSettingsCard.tsx)
  - Steps: upload valid admissions JSON; assert colleges appear in UI.
  - Verify: `npm run test:e2e -- e2e/b238-ac.spec.ts`

- [x] **B239** — Render/a11y test for import overwrite confirm modal
  - Why: destructive import confirm must render predictable copy and actions.
  - Files: [src/components/ImportOverwriteConfirm.tsx](../src/components/ImportOverwriteConfirm.tsx), [src/components/ImportOverwriteConfirm.test.tsx](../src/components/ImportOverwriteConfirm.test.tsx)
  - Steps: SSR render test for title, body, confirm/cancel buttons.
  - Verify: `npm test -- ImportOverwriteConfirm`

- [x] **B240** — E2E: backup overdue nudge on Today/Settings
  - Why: [backupReminder.ts](../src/lib/backupReminder.ts) nudge surfacing untested in browser.
  - Files: [e2e/b240-ac.spec.ts](../e2e/b240-ac.spec.ts), [src/lib/backupReminder.ts](../src/lib/backupReminder.ts)
  - Steps: seed stale `lastBackupAt`; assert nudge visible on Today or Settings.
  - Verify: `npm run test:e2e -- e2e/b240-ac.spec.ts`

- [x] **B241** — CHANGELOG §AC + v2.19.0 gate
  - Why: close reliability arc with release notes (folded into v2.20.0 single release).
  - Files: [CHANGELOG.md](../CHANGELOG.md)
  - Verify: CHANGELOG §AC themes documented under [2.20.0]

---

## Arc AD — Study loop depth (B242–B248)

**Verify §AD:** `npm run test:e2e -- e2e/b242-ac e2e/b243-ac e2e/b244-ac e2e/b245-ac e2e/b246-ac e2e/b247-ac` + `npm test -- satDiagnosticIntegration`

- [x] **B242** — E2E: Today hero `drill_after_daily5` → drill session
  - Files: [e2e/b242-ac.spec.ts](../e2e/b242-ac.spec.ts), [src/lib/todayHero.ts](../src/lib/todayHero.ts), [src/features/dashboard/widgets/PriorityHero.tsx](../src/features/dashboard/widgets/PriorityHero.tsx)
  - Verify: `npm run test:e2e -- e2e/b242-ac.spec.ts`

- [x] **B243** — E2E: lesson complete → “Next for this gap” strip
  - Files: [e2e/b243-ac.spec.ts](../e2e/b243-ac.spec.ts), [src/features/lesson/LessonPage.tsx](../src/features/lesson/LessonPage.tsx), [src/lib/satRecommendedLessons.ts](../src/lib/satRecommendedLessons.ts)
  - Verify: `npm run test:e2e -- e2e/b243-ac.spec.ts`

- [x] **B244** — E2E: hub mistake → drill weakest chain
  - Files: [e2e/b244-ac.spec.ts](../e2e/b244-ac.spec.ts), [src/features/sat/SatDrillPage.tsx](../src/features/sat/SatDrillPage.tsx)
  - Verify: `npm run test:e2e -- e2e/b244-ac.spec.ts`

- [x] **B245** — E2E: Draft 3 completion summary on SAT hub
  - Files: [e2e/b245-ac.spec.ts](../e2e/b245-ac.spec.ts), [src/lib/satDraft3Nudge.ts](../src/lib/satDraft3Nudge.ts)
  - Verify: `npm run test:e2e -- e2e/b245-ac.spec.ts`

- [x] **B246** — E2E: `/review` SRS queue smoke
  - Files: [e2e/b246-ac.spec.ts](../e2e/b246-ac.spec.ts), [src/features/review/ReviewPage.tsx](../src/features/review/ReviewPage.tsx)
  - Verify: `npm run test:e2e -- e2e/b246-ac.spec.ts`

- [x] **B247** — E2E: Simple mode toggle — calmer Today, no SAT/college cards
  - Files: [e2e/b247-ac.spec.ts](../e2e/b247-ac.spec.ts), [src/lib/uiMode.ts](../src/lib/uiMode.ts), [e2e/helpers/seed.ts](../e2e/helpers/seed.ts)
  - Verify: `npm run test:e2e -- e2e/b247-ac.spec.ts`

- [x] **B248** — Integration: Draft 3 diagnostic complete → mastery + drill queue
  - Files: [src/lib/satDiagnosticIntegration.test.ts](../src/lib/satDiagnosticIntegration.test.ts)
  - Verify: `npm test -- satDiagnosticIntegration`

---

## Arc AE — OSS / ship confidence (B249–B254)

**Verify §AE:** `npm run build:public` + `CI=1 npm run test:e2e:public` + `node scripts/sync-public-repo.mjs --dry-run`

- [x] **B249** — E2E: PWA update banner (full build)
  - Files: [e2e/pwa-update.spec.ts](../e2e/pwa-update.spec.ts), [src/components/ServiceWorkerUpdateBanner.tsx](../src/components/ServiceWorkerUpdateBanner.tsx), [src/lib/serviceWorker.ts](../src/lib/serviceWorker.ts)
  - Steps: `window.learnv2TestSwUpdate` test hook triggers waiting SW; banner appears.
  - Verify: `npm run test:e2e -- e2e/pwa-update.spec.ts`

- [x] **B250** — E2E: PWA update banner (public profile)
  - Files: [e2e/pwa-update.public.spec.ts](../e2e/pwa-update.public.spec.ts)
  - Verify: `CI=1 npm run test:e2e:public -- e2e/pwa-update.public.spec.ts`

- [x] **B251** — Sync script runs `test:e2e:public` in worktree
  - Files: [scripts/sync-public-repo.mjs](../scripts/sync-public-repo.mjs), [scripts/public-strip-paths.txt](../scripts/public-strip-paths.txt)
  - Verify: `node scripts/sync-public-repo.mjs --dry-run`

- [x] **B252** — Document `doctor:public` in BATCHES + CONTRIBUTING
  - Files: [BATCHES.md](../BATCHES.md), [CONTRIBUTING.md](../CONTRIBUTING.md)
  - Verify: both mention `npm run doctor:public`

- [x] **B253** — Public e2e: backup export + ⌘K foundation-only actions
  - Files: [e2e/public-profile.public.spec.ts](../e2e/public-profile.public.spec.ts)
  - Verify: `CI=1 npm run test:e2e:public`

- [x] **B254** — ROADMAP hygiene + CHANGELOG §AE + v2.20.0 + public sync
  - Files: [ROADMAP.md](../ROADMAP.md), [CHANGELOG.md](../CHANGELOG.md), `node scripts/bump-version.mjs set 2.20.0`
  - Verify: `npm run doctor` && `npm run test:e2e:all` green; learnv2-public PR merged

---

## Explicitly out of scope

- Mobile nav / 480px layout / compact mobile status row
- Backend, accounts, server sync
- Bulk SAT MC authoring (`sat:coverage:stretch` remains non-blocking)
- Study intent → Daily 5 selection changes
- Deleting user progress data

## Merge checklist (Session 0 + §AC–§AE)

- [x] learnv2-public CI: `doctor:public` + skipped `e2e-full` on stripped tree
- [x] Merge learnv2-public PR; delete stale `sync/*` branches
- [x] CHANGELOG + BATCHES session log + Known issues **2.20.0**
- [x] ROADMAP shipped lines updated
- [x] [docs/agent-plan-9d.md](agent-plan-9d.md) merge checklist checked
- [x] This plan authored and all batches marked done
