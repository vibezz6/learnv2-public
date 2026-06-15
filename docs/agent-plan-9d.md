## Agent instructions (read every session)

- Open this file + [BATCHES.md](../BATCHES.md) Current position
- Run `npm run doctor` before new work; fix failures first
- Implement batches in order unless a dependency note says otherwise
- After each batch: run its Verify line; only then mark `[x]` in THIS file
- Keep lint/test/build green between batches
- End of each session: update BATCHES.md (status, Current position, Session log), bump version if releasing an arc, commit; push only when user asks
- Do NOT implement items listed under "Explicitly out of scope"
- Read [.cursor/rules/batches.mdc](../.cursor/rules/batches.mdc) when user says "work on batches"

## Snapshot at plan time

- Version: 2.16.0
- Last batch done: B184
- Repos: learnv2 (private), learnv2-public (OSS, `VITE_APP_PROFILE=public`)
- Profile gates: [src/lib/buildFeatures.ts](../src/lib/buildFeatures.ts) — `includeSat`, `includeCollege`, `isSubjectAllowed()`
- Health: `npm run doctor` (lint + test + curriculum:lint + sat:coverage:strict + build); CI doctor job also runs `build:public`
- E2E: `npm run test:e2e:all` (48 full + 4 public)
- Public sync: `node scripts/sync-public-repo.mjs` → PR on vibezz6/learnv2-public

## 9-day calendar

| Day | Arc | Deep sessions (batch IDs) | Shallow sessions (verify/sync) | Release target |
|-----|-----|---------------------------|--------------------------------|----------------|
| 1 | §Z Reliability | B185–B191 (cross-tab tests + backup hardening) | `npm test -- crossTabSync backupFormat` | — |
| 2 | §Z Reliability | B192–B197 (keyboard + storage matrix) | `npm test -- storageJson` | — |
| 3 | §Z Reliability | B198–B200 (doctor parity + release) | `npm run test:e2e:all` + 4-route keyboard pass | **v2.17.0** |
| 4 | §AA Study loop | B201–B207 (e2e chains: queue, snooze, stats, mastery) | `npm run doctor` | — |
| 5 | §AA Study loop | B208–B213 (hub/week-plan/focus integration e2e) | `npm run test:e2e` (full profile subset) | — |
| 6 | §AA Study loop | B214–B216 (print smoke + arc gate) | `npm run test:e2e:all` | — |
| 7 | §AB Public OSS | B217–B223 (strip + manifest + README + public e2e) | `npm run build:public` | — |
| 8 | §AB Public OSS | B224–B229 (PWA public e2e + CI + sync hygiene) | CI workflow review locally | — |
| 9 | §AB Public OSS | B230–B232 (doctor confirm + changelog + release) | `sync-public-repo.mjs --dry-run` then merge checklist | **v2.18.0** |

---

## Arc Z — Reliability and data safety (B185–B200)

**Verify §Z:** `npm run doctor` + crossTab/backup unit suites + desktop keyboard spot-check on `/subjects/sat-prep#skills` and ⌘K.

- [x] **B185** — Cross-tab sync debounce unit tests
  - Why: B157 shipped `crossTabSync.ts` but no `crossTabSync.test.ts` exists on disk.
  - Files: [src/lib/crossTabSync.ts](../src/lib/crossTabSync.ts), new `src/lib/crossTabSync.test.ts`
  - Steps: mock `window` + `storage` event; assert debounced `rehydrate` (120ms); ignore non-`learnv2_`/`learnapp_` keys; assert `initCrossTabSync` is idempotent.
  - Verify: `npm test -- crossTabSync`

- [x] **B186** — Cross-tab refresh after backup import
  - Why: Settings import reloads one tab; other tabs should rehydrate without manual refresh.
  - Files: [src/lib/crossTabSync.ts](../src/lib/crossTabSync.ts), [src/features/settings/SettingsPage.tsx](../src/features/settings/SettingsPage.tsx), [src/lib/backupFormat.ts](../src/lib/backupFormat.ts)
  - Steps: export `broadcastStorageChange(key)` (or dispatch synthetic `storage` events per restored key); call for each restored key after import before reload; add unit test that listener schedules rehydrate.
  - Verify: `npm test -- crossTabSync`

- [x] **B187** — Malformed backup JSON aborts with zero writes
  - Why: corrupt file must not partially overwrite progress.
  - Files: [src/lib/backupFormat.ts](../src/lib/backupFormat.ts), [src/lib/backupFormat.test.ts](../src/lib/backupFormat.test.ts)
  - Steps: seed storage with known keys; test `restoreManagedStorageBackup` with invalid JSON + truncated JSON; assert storage unchanged; assert `{ success: false }`.
  - Verify: `npm test -- backupFormat`

- [x] **B188** — Atomic restore: validate all keys before any `setItem`
  - Why: unsupported managed key currently fails mid-restore after partial writes.
  - Files: [src/lib/backupFormat.ts](../src/lib/backupFormat.ts), [src/lib/storageRegistry.ts](../src/lib/storageRegistry.ts), [src/lib/backupFormat.test.ts](../src/lib/backupFormat.test.ts)
  - Steps: two-pass restore (validate → write); add test: backup with invalid key leaves prior storage intact.
  - Verify: `npm test -- backupFormat`

- [x] **B189** — Import quota failure handling
  - Why: large backups can hit `QuotaExceededError` mid-import.
  - Files: [src/lib/backupFormat.ts](../src/lib/backupFormat.ts), [src/lib/backupFormat.test.ts](../src/lib/backupFormat.test.ts)
  - Steps: wrap `setItem` in try/catch; return `{ success: false, error }` with partial `importReport`; test with throwing mock storage.
  - Verify: `npm test -- backupFormat`

- [x] **B190** — Import report formatter + Settings inline summary
  - Why: B163 reports counts in code but success toast is dense; users need scannable restored/skipped/missing summary.
  - Files: [src/features/settings/SettingsPage.tsx](../src/features/settings/SettingsPage.tsx), [src/lib/backupFormat.ts](../src/lib/backupFormat.ts), new `src/lib/backupImportSummary.ts` + test
  - Steps: extract `formatBackupImportReport(report)`; render inline success panel with restored/skipped/missing/versionNote; unit test formatter strings.
  - Verify: `npm test -- backupImportSummary`

- [x] **B191** — Unsupported key error before any write
  - Why: complements B188 — fail fast when backup contains disallowed managed key.
  - Files: [src/lib/backupFormat.ts](../src/lib/backupFormat.ts), [src/lib/backupFormat.test.ts](../src/lib/backupFormat.test.ts)
  - Steps: backup with unknown managed key; assert zero keys changed; Settings shows error (no reload).
  - Verify: `npm test -- backupFormat`

- [x] **B192** — SAT mastery rows keyboard roving tabindex
  - Why: B167 covered lesson tree; `#skills` mastery rows still lack keyboard navigation.
  - Files: [src/features/sat/SatSkillMasterySection.tsx](../src/features/sat/SatSkillMasterySection.tsx)
  - Steps: add `tabIndex={0}` + ArrowUp/Down on drill/action rows in `#skills`; skip when focus outside list.
  - Verify: keyboard-only navigate 3+ mastery rows on `/subjects/sat-prep#skills` at `md+`

- [x] **B193** — SAT mastery Home/End keyboard
  - Why: complete desktop a11y for mastery list navigation.
  - Files: [src/features/sat/SatSkillMasterySection.tsx](../src/features/sat/SatSkillMasterySection.tsx)
  - Steps: Home focuses first row, End focuses last; only when focus inside mastery list.
  - Verify: manual keyboard check at `/subjects/sat-prep#skills`

- [x] **B194** — SAT mastery Escape restores section focus
  - Why: Escape should return focus to section heading without trapping.
  - Files: [src/features/sat/SatSkillMasterySection.tsx](../src/features/sat/SatSkillMasterySection.tsx)
  - Steps: Escape from focused row blurs list and focuses `#skills` heading or prior focus; no palette conflict.
  - Verify: manual keyboard check at `md+`

- [x] **B195** — Command palette public profile unit test
  - Why: runtime gates exist in [CommandPalette.tsx](../src/features/search/CommandPalette.tsx) but lack automated public-profile coverage.
  - Files: [src/features/search/CommandPalette.tsx](../src/features/search/CommandPalette.tsx), new `src/features/search/CommandPalette.public.test.ts` (mock `buildFeatures`)
  - Steps: assert SAT/college actions absent when `includeSat`/`includeCollege` false; present in full profile.
  - Verify: `npm test -- CommandPalette.public`

- [x] **B196** — ComponentErrorBoundary export uses `exportManagedStorage`
  - Why: recovery path must match Settings export key set.
  - Files: [src/components/ComponentErrorBoundary.tsx](../src/components/ComponentErrorBoundary.tsx), [src/lib/backupFormat.ts](../src/lib/backupFormat.ts)
  - Steps: add render test that export button triggers download with managed keys only; mock `exportManagedStorage` if needed.
  - Verify: `npm test -- ComponentErrorBoundary`

- [x] **B197** — `readJsonSafe` quarantine test matrix expansion
  - Why: B165 corrupt-key path needs coverage for non-object JSON and sidecar writes.
  - Files: [src/lib/storageJson.ts](../src/lib/storageJson.ts), [src/lib/storageJson.test.ts](../src/lib/storageJson.test.ts)
  - Steps: add cases for array JSON, wrong shape, `*_corrupt_backup` sidecar written.
  - Verify: `npm test -- storageJson`

- [x] **B198** — `npm run doctor` includes `build:public`
  - Why: local health check should match CI doctor job (B182 CI has both builds; package.json doctor does not).
  - Files: [package.json](../package.json), [BATCHES.md](../BATCHES.md) Health check line
  - Steps: append `&& npm run build:public` to doctor script; update BATCHES Health check description.
  - Verify: `npm run doctor`

- [x] **B199** — CHANGELOG §Z entry
  - Why: document B185–B198 for release notes.
  - Files: [CHANGELOG.md](../CHANGELOG.md)
  - Steps: Unreleased section lists cross-tab, backup edges, keyboard, doctor parity.
  - Verify: CHANGELOG mentions §Z themes

- [x] **B200** — Release v2.17.0 + desktop a11y spot-check
  - Why: close §Z with version bump and manual keyboard pass.
  - Files: [package.json](../package.json), [src/lib/version.ts](../src/lib/version.ts) via `node scripts/bump-version.mjs set 2.17.0`
  - Steps: bump version; run doctor + e2e:all; keyboard-only `/`, `/sat/drill`, `/subjects/sat-prep#skills`, ⌘K.
  - Verify: `npm run doctor` && `npm run test:e2e:all` green

---

## Arc AA — Study loop depth (B201–B216)

**Verify §AA:** new e2e specs green + integration tests + campus print check.

- [x] **B201** — E2E: Today drill queue card starts drill session
  - Why: [DrillQueueTodayCard.tsx](../src/features/dashboard/widgets/DrillQueueTodayCard.tsx) has unit tests but no browser coverage.
  - Files: new `e2e/b201-aa.spec.ts`, [src/features/dashboard/widgets/DrillQueueTodayCard.tsx](../src/features/dashboard/widgets/DrillQueueTodayCard.tsx), [src/lib/satDrillQueue.ts](../src/lib/satDrillQueue.ts)
  - Steps: seed queue via localStorage; Today shows card; click navigates to `/sat/drill` or starts session with skill param.
  - Verify: `npm run test:e2e -- e2e/b201-aa.spec.ts`

- [x] **B202** — E2E: Draft 3 snooze then hub nudge returns
  - Why: [satDraft3Nudge.ts](../src/lib/satDraft3Nudge.ts) is unit-tested; browser snooze/resurface path is not.
  - Files: new `e2e/b202-aa.spec.ts`, [src/lib/nudgeSnooze.ts](../src/lib/nudgeSnooze.ts), [src/lib/satDraft3Nudge.ts](../src/lib/satDraft3Nudge.ts)
  - Steps: snooze draft-3 nudge; advance date via localStorage; reload SAT hub; nudge visible again.
  - Verify: `npm run test:e2e -- e2e/b202-aa.spec.ts`

- [x] **B203** — E2E: stats mistake bars click-through to drill
  - Why: B144 audited drill hrefs; dedicated browser test for bar → drill navigation is missing.
  - Files: new `e2e/b203-aa.spec.ts`, [src/features/stats/widgets/MistakeCategoriesBars.tsx](../src/features/stats/widgets/MistakeCategoriesBars.tsx)
  - Steps: seed mistakes; `/stats` expand analytics if needed; click bar link; assert URL has `?skill=` or drill category.
  - Verify: `npm run test:e2e -- e2e/b203-aa.spec.ts`

- [x] **B204** — Integration test: mistake triage → drill schedule alignment
  - Why: lock priority ordering between triage and schedule modules (distinct from B174 diagnostic test).
  - Files: [src/lib/satMistakeTriage.ts](../src/lib/satMistakeTriage.ts), [src/lib/satDrillSchedule.ts](../src/lib/satDrillSchedule.ts), new `src/lib/satMistakeDrillIntegration.test.ts`
  - Steps: log mistakes on two skills; assert `getNextDrillCategory` prefers higher-priority triage skill.
  - Verify: `npm test -- satMistakeDrillIntegration`

- [x] **B205** — Unit test: `todayPriority` profile gates
  - Why: [todayPriority.test.ts](../src/lib/todayPriority.test.ts) covers urgent college but not `includeSat`/`includeCollege` suppression.
  - Files: [src/lib/todayPriority.ts](../src/lib/todayPriority.ts), [src/lib/todayPriority.test.ts](../src/lib/todayPriority.test.ts), [src/lib/buildFeatures.ts](../src/lib/buildFeatures.ts)
  - Steps: mock/vi.mock `buildFeatures`; assert SAT/college priorities hidden on public profile.
  - Verify: `npm test -- todayPriority`

- [x] **B206** — E2E: mastery weakest Drill link with skill param
  - Why: B169 checks drill link exists; assert landing URL includes correct `?skill=` for weakest row.
  - Files: new `e2e/b206-aa.spec.ts`, [src/features/sat/SatSkillMasterySection.tsx](../src/features/sat/SatSkillMasterySection.tsx)
  - Steps: seed mistakes for known `skillId`; click Drill on mastery row; assert drill page query param.
  - Verify: `npm run test:e2e -- e2e/b206-aa.spec.ts`

- [x] **B207** — E2E: week plan card package link
  - Why: college week plan → package navigation is untested end-to-end.
  - Files: new `e2e/b207-aa.spec.ts`, [src/features/dashboard/widgets/WeekPlanCard.tsx](../src/features/dashboard/widgets/WeekPlanCard.tsx), [src/lib/colleges.ts](../src/lib/colleges.ts)
  - Steps: seed college + checklist item; Today week plan shows package link; click lands on `/campus/application`.
  - Verify: `npm run test:e2e -- e2e/b207-aa.spec.ts`

- [x] **B208** — Integration test: urgent admissions rows feed Today priority
  - Why: connect [admissionsSummary.ts](../src/lib/admissionsSummary.ts) output to [todayPriority.ts](../src/lib/todayPriority.ts) contract.
  - Files: [src/lib/admissionsSummary.ts](../src/lib/admissionsSummary.ts), [src/lib/todayPriority.ts](../src/lib/todayPriority.ts), new `src/lib/todayAdmissionsIntegration.test.ts`
  - Steps: seed college within 7d deadline; assert `buildTodayPriority` returns `urgent_college` using same row data.
  - Verify: `npm test -- todayAdmissionsIntegration`

- [x] **B209** — E2E: SAT recommended lessons card navigates to lesson
  - Why: recommended-lessons CTA on SAT hub lacks browser coverage.
  - Files: new `e2e/b209-aa.spec.ts`, [src/features/sat/SatRecommendedLessonsCard.tsx](../src/features/sat/SatRecommendedLessonsCard.tsx)
  - Steps: seed progress unlocking a recommended node; click lesson link; assert lesson route loads.
  - Verify: `npm run test:e2e -- e2e/b209-aa.spec.ts`

- [x] **B210** — E2E: diagnostic incomplete shows resume CTA
  - Why: SAT diagnostic resume path on hub is untested in browser.
  - Files: new `e2e/b210-aa.spec.ts`, [src/features/sat/SatDiagnosticSection.tsx](../src/features/sat/SatDiagnosticSection.tsx)
  - Steps: seed in-progress Draft 1 attempt; open SAT hub diagnostic section; assert resume button visible and navigates.
  - Verify: `npm run test:e2e -- e2e/b210-aa.spec.ts`

- [x] **B211** — E2E: SAT hub drill queue section starts drill
  - Why: [SatDrillQueueSection](../src/features/sat/SatDrillQueueSection.tsx) on hub is untested end-to-end.
  - Files: new `e2e/b211-aa.spec.ts`, [src/features/sat/SatDrillQueueSection.tsx](../src/features/sat/SatDrillQueueSection.tsx)
  - Steps: seed drill queue; SAT hub section shows next category; start navigates to drill.
  - Verify: `npm run test:e2e -- e2e/b211-aa.spec.ts`

- [x] **B212** — E2E: SAT focus session complete modal drill CTA
  - Why: B87 covers college package path; SAT focus-complete next-steps need browser coverage.
  - Files: [e2e/b87-m.spec.ts](../e2e/b87-m.spec.ts) or new `e2e/b212-aa.spec.ts`, [src/features/session/SessionCompleteModal.tsx](../src/features/session/SessionCompleteModal.tsx)
  - Steps: complete SAT focus session; modal shows drill or SAT hub CTA; click navigates correctly.
  - Verify: `npm run test:e2e -- e2e/b212-aa.spec.ts`

- [x] **B213** — Integration test: micro-drill selection prefers weak skill match
  - Why: lock [satMicroDrills.ts](../src/lib/satMicroDrills.ts) + [satSkillMatch.ts](../src/lib/satSkillMatch.ts) ranking for logged mistakes.
  - Files: [src/lib/satMicroDrills.ts](../src/lib/satMicroDrills.ts), [src/lib/satSkillMatch.ts](../src/lib/satSkillMatch.ts), new `src/lib/satMicroDrillIntegration.test.ts`
  - Steps: seed mistakes on two skills; assert drill question selection favors higher-priority weak skill.
  - Verify: `npm test -- satMicroDrillIntegration`

- [x] **B214** — E2E: campus print summary minimal seed
  - Why: B149/B156 cover print smoke; empty/minimal seed heading path needs explicit coverage.
  - Files: [e2e/b149-u.spec.ts](../e2e/b149-u.spec.ts) or new `e2e/b214-aa.spec.ts`, [src/features/campus/CampusPrintSummaryPage.tsx](../src/features/campus/CampusPrintSummaryPage.tsx)
  - Steps: seed one college; open print summary; assert generated date + school name in print root.
  - Verify: `npm run test:e2e -- e2e/b214-aa.spec.ts`

- [x] **B215** — CHANGELOG §AA entry
  - Why: document study-loop e2e and integration coverage.
  - Files: [CHANGELOG.md](../CHANGELOG.md)
  - Steps: list B201–B214 user-visible outcomes.
  - Verify: CHANGELOG updated

- [x] **B216** — Arc AA verification gate
  - Why: confirm all §AA e2e + doctor before public OSS arc.
  - Files: none (ops only)
  - Steps: run full e2e suite; fix any flakes; log session note in BATCHES.md when copying arc later.
  - Verify: `npm run doctor` && `npm run test:e2e:all` green

---

## Arc AB — Public OSS and ship confidence (B217–B232)

**Verify §AB:** `build:public` + public e2e + sync dry-run + learnv2-public PR.

- [x] **B217** — Public sync strip list for dormant SAT/college assets
  - Why: deferred §Z+ — inactive SAT/college files still ship to learnv2-public.
  - Files: [scripts/sync-public-repo.mjs](../scripts/sync-public-repo.mjs), new `scripts/public-strip-paths.txt`
  - Steps: after rsync to worktree, delete listed paths (`src/curriculum/data/sat-prep.json`, `src/data/satPretest*.ts`, etc.); **private repo unchanged**.
  - Verify: `node scripts/sync-public-repo.mjs --dry-run` documents strip step

- [x] **B218** — Strip validation: public build in sync worktree
  - Why: stripped tree must still pass `build:public` before public PR.
  - Files: [scripts/sync-public-repo.mjs](../scripts/sync-public-repo.mjs)
  - Steps: run `npm ci && npm run build:public` in worktree before commit; fail sync on error.
  - Verify: `--dry-run` output mentions `build:public` check

- [x] **B219** — Profile-aware PWA manifest copy
  - Why: [public/manifest.json](../public/manifest.json) still says "SAT and study workspace" on public deploy.
  - Files: [public/manifest.json](../public/manifest.json), [vite.config.ts](../vite.config.ts), [src/lib/buildFeatures.ts](../src/lib/buildFeatures.ts)
  - Steps: when `VITE_APP_PROFILE=public`, emit manifest name/description for math/foundations only (Vite plugin or build hook).
  - Verify: `npm run build:public && grep -i sat dist/manifest.webmanifest` exits 1

- [x] **B220** — README screenshots section
  - Why: ROADMAP good-first issue; OSS discoverability.
  - Files: [README.md](../README.md), `docs/images/` (add 2–3 PNGs or `scripts/capture-readme-shots.mjs` with capture instructions)
  - Steps: Today + SAT hub screenshots; alt text; note full vs public in caption.
  - Verify: README image paths resolve in repo

- [x] **B221** — CONTRIBUTING two-build matrix
  - Why: B180 started two-profile docs; expand for contributors.
  - Files: [CONTRIBUTING.md](../CONTRIBUTING.md), [README.md](../README.md)
  - Steps: table: command, profile, what ships; link `buildFeatures.ts` and `test:e2e:public`.
  - Verify: CONTRIBUTING mentions `VITE_APP_PROFILE` + both e2e commands

- [x] **B222** — Public e2e: stats page has no SAT widgets
  - Why: runtime gates must hold on stats surfaces.
  - Files: [e2e/public-profile.public.spec.ts](../e2e/public-profile.public.spec.ts), [src/features/stats/StatsPage.tsx](../src/features/stats/StatsPage.tsx)
  - Steps: seed minimal progress; `/stats` has no SAT weekly card or mistake bars.
  - Verify: `npm run test:e2e:public`

- [x] **B223** — PWA smoke e2e for public build
  - Why: ROADMAP "PWA two-build e2e" — only [e2e/pwa.spec.ts](../e2e/pwa.spec.ts) exists (full profile).
  - Files: new `e2e/pwa.public.spec.ts`, [playwright.config.ts](../playwright.config.ts)
  - Steps: mirror pwa.spec under public profile; manifest has no SAT copy.
  - Verify: `npm run test:e2e:public -- e2e/pwa.public.spec.ts`

- [x] **B224** — CI Playwright browser cache
  - Why: speed up e2e job on every PR.
  - Files: [.github/workflows/ci.yml](../.github/workflows/ci.yml)
  - Steps: `actions/cache` on `~/.cache/ms-playwright`; key from playwright version in package-lock.
  - Verify: CI e2e job green on PR

- [x] **B225** — CI split e2e: full vs public parallel jobs
  - Why: faster feedback; isolates public-profile flakes.
  - Files: [.github/workflows/ci.yml](../.github/workflows/ci.yml)
  - Steps: matrix or two jobs: `npm run test:e2e` and `npm run test:e2e:public`; both need build steps.
  - Verify: CI green

- [x] **B226** — Document learnv2-public stale branch cleanup
  - Why: handoff optional follow-up not yet documented.
  - Files: [docs/session-handoff-public-slim-2026-06.md](../docs/session-handoff-public-slim-2026-06.md)
  - Steps: add section: list/delete old `sync/*` branches on public remote after merge.
  - Verify: doc contains gh CLI or GitHub UI steps

- [x] **B227** — sync-public-repo PR body template
  - Why: repeatable OSS release hygiene.
  - Files: [scripts/sync-public-repo.mjs](../scripts/sync-public-repo.mjs)
  - Steps: `--dry-run` and success path print suggested PR title/body with version, strip summary, verify checklist.
  - Verify: `node scripts/sync-public-repo.mjs --dry-run` prints template

- [x] **B228** — SECURITY.md OSS scanning note
  - Why: [SECURITY.md](../SECURITY.md) exists but should reference B178–B179 CI scanners for public contributors.
  - Files: [SECURITY.md](../SECURITY.md)
  - Steps: add short section on gitleaks/trufflehog in CI; rotate keys if leaked.
  - Verify: SECURITY.md mentions secret scanning workflow

- [x] **B229** — Public strip paths inventory doc
  - Why: agents need a single reference for what gets stripped vs runtime-gated.
  - Files: new `docs/public-asset-strip.md`, [scripts/public-strip-paths.txt](../scripts/public-strip-paths.txt)
  - Steps: document each stripped path, why safe, and that private `main` keeps sources.
  - Verify: doc lists paths matching strip script

- [x] **B230** — Doctor + dual-build smoke confirmation
  - Why: after B198, confirm BATCHES Health check and agent instructions stay aligned.
  - Files: [BATCHES.md](../BATCHES.md), [docs/agent-plan-9d.md](agent-plan-9d.md) Snapshot section if needed
  - Steps: ensure Health check lists `build:public`; run doctor once to confirm timing acceptable.
  - Verify: `npm run doctor` green

- [x] **B231** — CHANGELOG §AB entry
  - Why: document OSS strip, manifest, CI, README.
  - Files: [CHANGELOG.md](../CHANGELOG.md)
  - Steps: list B217–B230.
  - Verify: CHANGELOG updated

- [x] **B232** — Release v2.18.0 + public sync PR
  - Why: ship §AB and sync learnv2-public.
  - Files: version bump via `node scripts/bump-version.mjs set 2.18.0`
  - Steps: doctor + e2e:all; desktop a11y spot-check; `node scripts/sync-public-repo.mjs`; open PR on learnv2-public.
  - Verify: `npm run doctor` && `npm run test:e2e:all` && sync dry-run OK

---

## Explicitly out of scope (9 days)

- Mobile nav, MobileStudyStrip redesign, 480px layout batches, compact mobile status row
- Backend, accounts, server sync, push notifications beyond tab-open reminders
- Bulk SAT MC authoring / stretch-to-10-MC-per-skill content expansion
- Study intent changing Daily 5 question selection
- Deleting or resetting user progress data
- ED/EA/RD schema expansion
- Paid subscriptions or analytics beyond existing Vercel hooks
- Re-shipping B163–B184 work (import partial keys, B169/B170 e2e, diagnostic integration, gitleaks CI, README two-build baseline)

## Risks and decision log

- **Public asset strip (B217–B218):** Strip runs only in learnv2-public sync worktree — never delete SAT/college sources from private `main`. If strip breaks `build:public`, fix exclude list before merging public PR.
- **Doctor + build:public (B198):** Adds build time locally; acceptable for CI parity.
- **E2E flake risk:** New AA specs seed localStorage — follow patterns in [e2e/b169-x.spec.ts](../e2e/b169-x.spec.ts) (`onboardingCompleted`, `reducedMotion`).
- **Cross-tab tests (B185–B186):** Use `vi.useFakeTimers()` for debounce; avoid flakiness in CI.
- **Manifest build hook (B219):** Prefer Vite `transformIndexHtml` or copy plugin over runtime manifest fetch.
- **Stale Jun 14 draft:** Transcript `2e620787` proposed overlapping batches; this plan dedupes against B157–B184 shipped work.

## Merge checklist (human/agent, end of day 9)

- [ ] Copy completed arcs §Z–§AB into [BATCHES.md](../BATCHES.md) (mark B185–B232 `[x]`, update Current position)
- [ ] Update [ROADMAP.md](../ROADMAP.md) shipped/partial lines (public strip, PWA two-build e2e, backup edges, integration e2e)
- [ ] [CHANGELOG.md](../CHANGELOG.md) + version **v2.18.0**
- [ ] `node scripts/sync-public-repo.mjs` + learnv2-public PR merged
- [ ] Session log entry for B185–B232 arc summary

---

```
---
SUMMARY: Nine-day plan balances three arcs: §Z hardens cross-tab sync, backup import edges (atomic/quota/malformed), mastery keyboard a11y, and doctor/CI parity (v2.17.0); §AA closes study-loop browser gaps with drill-queue, snooze, stats, week-plan, and integration tests; §AB strips dormant public-repo assets, profile-aware manifest/README/CI, and ships v2.18.0 with learnv2-public sync.
BATCH_RANGE: B185–B232
TARGET_VERSION_DAY9: v2.18.0
```
