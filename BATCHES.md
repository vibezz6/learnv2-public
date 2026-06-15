# Learn v2 — Improvement Batches

This is the control file for improving Learn v2 across many sessions. Open it at the
start of every working session. It tells you (or the agent) how to run the app, how to
confirm nothing is broken, exactly which batch to work next, and how to verify each one —
then you record progress so the next session picks up cleanly.

- Durability model: **local-only** (browser localStorage). No server, $0 ongoing. The
  safety net is disciplined export/import — see "Back up your data" below.
- Ordering: **reliability and data safety first**, then run/ops, testing, UI, then features.

---

## Current position

> **B01–B254 done.** Last session: §AC–§AE complete — cross-tab breadth, study-loop e2e, OSS **v2.20.0**.
> Local dev: `npm run dev` → http://127.0.0.1:8080. Run `npm run doctor` from the repo root. Version **v2.20.0**.
> **Public OSS:** `npm run doctor:public` when `sat-prep.json` is stripped; learnv2-public sync via `node scripts/sync-public-repo.mjs`.
> **Public deploy:** `VITE_APP_PROFILE=public` — math/CS/probability only; no SAT or college.
> **Simple mode:** Settings → Interface — calmer Today; Full mode restores all cards.
> **Scope:** computer/desktop study loop only — no new mobile nav, strips, or 480px layout batches until explicitly requested.

Update this line at the end of every session.

---

## How to use this file (session protocol)

1. Read this whole file top-to-bottom (it is short on purpose).
2. Run the **Health check** below. If anything fails, fix that first or log it under
   "Known issues" before starting new batches.
3. Find the first batch that is not `[x]` Done. Work forward from there (a typical session
   is ~10 batches, e.g. B01-B10).
4. For each batch: do the Steps, then run its **Verify** line. Only then mark it `[x]`.
5. Keep `npm run lint`, `npm test`, and `npm run build` green at all times. Never leave the
   tree broken between batches.
6. Update each batch's status box, update the **Current position** pointer, and append a
   **Session log** entry (date, batches done, anything notable/blocked).
7. Commit and push (one commit per session is fine: `batches: B01-B05 ...`).

To start a session you can just say: **"work on the next batches"** or **"do B11-B20"**.

---

## Run it yourself (no Cursor needed)

You never need Cursor to run or keep this app. Full details live in
[README.md](README.md#run-it-yourself-no-cursor-needed); the short version:

```bash
# Requires Node 20 or newer (Node 22 LTS recommended)
cd learnv2
npm install        # first time, or after pulling changes
npm run dev        # → open http://127.0.0.1:8080
```

- Production preview: `npm run build && npm run preview`.
- If the page is blank, nothing is listening on 8080 — re-run `npm run dev` in this folder.

## Back up your data (so you never lose progress)

All progress lives in this browser's localStorage for the origin you use (e.g.
`http://127.0.0.1:8080`). Clearing browser data, using a different browser, or a different
URL means different/empty data. To stay safe:

1. In the app: **Settings -> Backup -> Export progress** — saves `learnv2-backup-YYYY-MM-DD.json`.
2. Keep that file somewhere safe (cloud drive, repo-external folder). Export weekly.
3. To restore on any machine/browser: **Settings -> Import from file** and pick the JSON.

Backups cover every `learnv2_*` and `learnapp_*` key (OpenRouter API keys are excluded).

---

## Health check (run every session)

```bash
cd learnv2   # required — commands fail from outside the repo
npm install      # ensure deps present (use `npm ci` for a clean install)
npm run doctor   # lint + test + curriculum:lint + sat:coverage:strict + build + build:public
npm run doctor:public   # stripped-tree gate: lint + test:public + curriculum:lint (public) + build:public
npm run sat:coverage:stretch  # optional: report skills below 8 MC (non-blocking)
npm run dev      # smoke test http://127.0.0.1:8080, then stop
```

Optional: `npm run test:e2e` (Playwright) for end-to-end smoke; `npm run test:e2e:public` for the public-profile build; `npm run test:e2e:all` runs both.

**Desktop a11y spot-check (each release):** keyboard-only at `md+` on `/`, `/sat/drill`, `/subjects/sat-prep#skills`, and ⌘K (trap, arrows, focus restore). Record issues in session log if any.

## Status legend

- `[ ]` todo
- `[~]` in progress
- `[x]` done
- `[!]` blocked (explain in Known issues)

---

## Batches

### A. Reliability and data safety (do first)

- [x] **B01 — Storage write/quota hardening**
  - Why: localStorage writes can silently fail (quota, private mode); progress could vanish without warning.
  - Files: [src/lib/storageJson.ts](src/lib/storageJson.ts), [src/stores/progress.ts](src/stores/progress.ts) persist layer, [src/features/settings/widgets/StorageHealthPanel.tsx](src/features/settings/widgets/StorageHealthPanel.tsx).
  - Steps: detect failed writes / near-quota; expose a `storageOk` signal; show a clear in-app warning ("backup now") when writes fail; never throw on write.
  - Verify: add a unit test simulating a throwing `setItem`; app stays usable and surfaces a warning; `npm test` green.

- [x] **B02 — Schema versioning + safe load**
  - Why: a corrupt or future-shaped value should never white-screen the app.
  - Files: stores in [src/stores/](src/stores/), [src/lib/storageJson.ts](src/lib/storageJson.ts).
  - Steps: validate parsed shapes on load; on invalid data, fall back to defaults and quarantine the bad value (keep a `*_corrupt_backup` copy) instead of crashing.
  - Verify: tests feed malformed JSON to each store loader and assert safe defaults; no throw.

- [x] **B03 — Backup completeness + verified round-trip**
  - Why: a backup is only trustworthy if import restores exactly what export saved.
  - Files: [src/lib/backupFormat.ts](src/lib/backupFormat.ts), [src/lib/backupFormat.test.ts](src/lib/backupFormat.test.ts).
  - Steps: confirm all current `learnv2_*` keys are covered (preferences incl. `satTestDate`/`accountabilityLevel`, activity, SAT logs); exclude ephemeral keys (`learnv2_focus_session_v1`, `learnv2_reminders_fired_v1`); add an import "restored N / skipped M" self-check.
  - Verify: round-trip test (export -> clear -> import -> deep-equal) passes.

- [x] **B04 — Auto-backup nudge**
  - Why: people forget to export; a gentle reminder prevents catastrophic loss.
  - Files: new `src/lib/backupReminder.ts`, a small nudge in [src/features/dashboard/DashboardPage.tsx](src/features/dashboard/DashboardPage.tsx) or Settings.
  - Steps: track `lastBackupAt`; if older than N days, show a one-click "Export backup" nudge; record on export.
  - Verify: unit test for the "is backup overdue" logic; nudge renders when overdue.

- [x] **B05 — Error boundaries + recovery escape hatch**
  - Why: one component crash shouldn't lose the session or hide the data.
  - Files: [src/components/ComponentErrorBoundary.tsx](src/components/ComponentErrorBoundary.tsx), route mounts in [src/app/App.tsx](src/app/App.tsx).
  - Steps: ensure boundaries wrap routes/widgets; friendly fallback with "Reload" and "Export backup"; log the error locally.
  - Verify: a deliberately-throwing test component renders the fallback, not a white screen.

- [x] **B06 — Clean up synthetic SAT-quiz node pollution**
  - Why: Daily 5 / drill use synthetic node ids (`sat-daily-*`, `sat-drill-*`) that add junk entries to progress nodes + quiz-progress keys.
  - Files: [src/features/quiz/QuizPage.tsx](src/features/quiz/QuizPage.tsx), [src/features/quiz/quizProgress.ts](src/features/quiz/quizProgress.ts), [src/stores/progress.ts](src/stores/progress.ts), [src/lib/storagePrune.ts](src/lib/storagePrune.ts).
  - Steps: either route daily/drill completion through a non-node path, or prune `sat-daily-*`/`sat-drill-*` node + quizProgress keys on boot; ensure they never count toward completion stats.
  - Verify: after a Daily 5, `data.nodes` has no synthetic entry (or it is pruned); completion % unchanged; test added.

- [x] **B07 — Reminder reliability + honesty**
  - Why: notifications only fire while a tab is open; behavior must be predictable and de-duped.
  - Files: [src/lib/reminders.ts](src/lib/reminders.ts), [src/lib/serviceWorker.ts](src/lib/serviceWorker.ts), [src/features/settings/RemindersSettingsCard.tsx](src/features/settings/RemindersSettingsCard.tsx).
  - Steps: guard against duplicate scheduler init; show "fires only while a Learn v2 tab is open" + last-fired time in Settings; confirm `notificationclick` focuses an existing tab.
  - Verify: manual check (enable reminders, set time to now, confirm one fire + focus); add a test for the once-per-day guard.

- [x] **B08 — Date / timezone audit**
  - Why: streaks/minimum/daily keys use UTC; reminders use local time — risk of off-by-one near midnight.
  - Files: [src/stores/progress.ts](src/stores/progress.ts) (`getToday`), [src/lib/dailyMinimum.ts](src/lib/dailyMinimum.ts), [src/lib/reminders.ts](src/lib/reminders.ts), [src/lib/satCountdown.ts](src/lib/satCountdown.ts).
  - Steps: document the chosen convention; add tests crossing local midnight in a non-UTC timezone; fix any mismatch.
  - Verify: timezone-shifted tests pass for streak rollover and countdown.

- [x] **B09 — Tag completion activities with subjectId**
  - Why: `lesson_completed` / `quiz_completed` lack `subjectId`, so SAT-specific weekly stats are approximate.
  - Files: [src/stores/progress.ts](src/stores/progress.ts), [src/lib/studyActivity.ts](src/lib/studyActivity.ts), [src/lib/satWeeklyProgress.ts](src/lib/satWeeklyProgress.ts).
  - Steps: pass/record `subjectId` on completion events; use it in weekly SAT aggregation instead of the `sat-daily` id heuristic.
  - Verify: weekly SAT card counts SAT lessons/quizzes correctly; tests updated.

### B. Run-it-yourself / ops

- [x] **B10 — Beginner-proof README run + backup section**
  - Why: you must be able to run + protect the app with zero Cursor and minimal dev knowledge.
  - Files: [README.md](README.md).
  - Steps: expand the "Run it yourself" + "Back up your data" sections (install Node, exact commands, expected output, common failures, deploy + live URL note).
  - Verify: a fresh clone + the documented steps starts the app on 8080.

- [x] **B11 — Pin the runtime**
  - Why: it should still build years from now.
  - Files: [package.json](package.json) (`engines`), new `.nvmrc`.
  - Steps: add `"engines": { "node": ">=20" }` and `.nvmrc` (e.g. `22`); note it in README.
  - Verify: `npm install` warns on older Node; build works on the pinned version.

- [x] **B12 — `npm run doctor` one-shot health command**
  - Why: a single command to confirm the app is healthy each session.
  - Files: [package.json](package.json).
  - Steps: add `"doctor": "npm run lint && npm test && npm run build"`; reference it from the Health check above and `npm start`.
  - Verify: `npm run doctor` runs lint + test + build and exits 0.

- [x] **B13 — PWA / offline + update-flow verification**
  - Why: installable + offline + clean update banner are part of "always works".
  - Files: [public/sw.js](public/sw.js), [public/manifest.json](public/manifest.json), [src/lib/serviceWorker.ts](src/lib/serviceWorker.ts), [src/components/ServiceWorkerUpdateBanner.tsx](src/components/ServiceWorkerUpdateBanner.tsx).
  - Steps: verify install, offline load, and the SKIP_WAITING update flow on a production build; document install steps.
  - Verify: `npm run build && npm run preview`, install as PWA, go offline, app still loads.

- [x] **B14 — GitHub Pages deploy verification**
  - Why: a working public URL is a free backup of the running app.
  - Files: [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml), [vite.config.ts](vite.config.ts) (base path).
  - Steps: confirm the workflow builds + deploys; verify base path + asset URLs; document the live URL has separate storage from localhost.
  - Verify: a push to `main` deploys; the live site loads with working assets.

### C. Testing and QA

- [x] **B15 — Unit tests for new logic**
  - Why: lock in the Phase 1-5 behavior.
  - Files: [src/stores/focusSession.ts](src/stores/focusSession.ts), [src/lib/satCountdown.ts](src/lib/satCountdown.ts), [src/lib/satWeeklyProgress.ts](src/lib/satWeeklyProgress.ts), [src/lib/reminders.ts](src/lib/reminders.ts).
  - Steps: add tests for focus-session start/finish/cancel + minute capping, countdown edge cases, weekly aggregation, reminder edges.
  - Verify: new tests pass; coverage of these modules is meaningful.

- [x] **B16 — Render/smoke tests for new UI**
  - Why: catch crashes in the new surfaces.
  - Files: SessionBar, SessionCompleteModal, [src/components/StatusBar.tsx](src/components/StatusBar.tsx), RightNowHero, TodayMinimumStrip, RemindersSettingsCard.
  - Steps: minimal render tests (mount with mock state, assert key text/controls).
  - Verify: tests pass headless.

- [x] **B17 — Playwright e2e flows**
  - Why: prove the core loops work end-to-end.
  - Files: [e2e/](e2e/), [playwright.config.ts](playwright.config.ts).
  - Steps: cover start-session ritual, Daily 5 completion, Settings goal/SAT date, theme toggle, export/import round-trip.
  - Verify: `npm run test:e2e` green locally.

- [x] **B18 — CI gate on PRs**
  - Why: stop regressions from merging.
  - Files: new `.github/workflows/ci.yml`.
  - Steps: run lint + test + build on pull requests and pushes.
  - Verify: a PR shows the checks running and passing.

### D. UI / color (the "almost there" pass)

- [x] **B19 — Palette refinement + contrast**
  - Why: the look is close but the color/feel needs a final tune (your call-out).
  - Files: [src/index.css](src/index.css).
  - Steps: audit text/accent contrast to WCAG AA in dark + light; refine accent + surfaces + shadows + grid overlay; document the final tokens.
  - Verify: spot-check key screens in both themes; no low-contrast text.

- [x] **B20 — Finalize subject-accent harmony (incl. light mode)**
  - Files: [src/lib/subjectAccent.ts](src/lib/subjectAccent.ts).
  - Steps: confirm the cool palette reads well on light surfaces; tweak any muddy hues.
  - Verify: subject dots/borders look cohesive in both themes.

- [x] **B21 — Status bar / session bar polish**
  - Files: [src/components/StatusBar.tsx](src/components/StatusBar.tsx), [src/features/session/SessionBar.tsx](src/features/session/SessionBar.tsx).
  - Done: SessionBar now sits above the mobile nav (`bottom: mobile-nav + 0.5rem`) and the desktop status bar (`md: statusbar + 0.5rem`) so it never overlaps; StatusBar body bumped from `text-subtle` to `text-muted` for AA legibility; cancel button given a 44px touch target.
  - Verify: clean on desktop + mobile; no overlap during a session. (e2e session ritual green.)

- [x] **B22 — Typography + spacing rhythm**
  - Files: [src/index.css](src/index.css), dashboard widgets.
  - Done: contrast/legibility sweep replacing 11-12px `text-subtle` body copy with `text-muted` (StatusBar, Today footer, RightNowHero diagnostic note, ContinueHero lesson index, Reminders hint); "not met" minimum icon now `--warning`.
  - Verify: pages read consistently; no low-contrast small text.

- [x] **B23 — Today hierarchy + empty states + motion**
  - Files: [src/features/dashboard/](src/features/dashboard/), dialogs.
  - Done: unified modal entrance motion (`modal-in` on ConfirmDialog + LevelUpModal to match SessionCompleteModal); minimum-strip "not met" state now color-distinct.
  - Verify: Today still reads as one obvious action; consistent motion.

- [x] **B24 — Accessibility sweep**
  - Files: app-wide.
  - Done: shared `useEscapeKey` hook + Escape/backdrop dismissal on ConfirmDialog, SessionCompleteModal, LevelUpModal (with initial focus on Confirm's cancel); `focus-visible` ring on Button; quiz progressbar `aria-label`; StatusBar per-segment `aria-label`s; review badge exposed in nav `aria-label`; `aria-pressed` on reminder/accountability toggles; robust `prefers-reduced-motion` reset (incl. `.app-chrome` + global belt).
  - Verify: keyboard-only pass works; reduced-motion honored; tests green.

- [x] **B25 — Mobile (480px) polish for new surfaces**
  - Files: [src/app/AppShell.tsx](src/app/AppShell.tsx), SessionBar.
  - Done: SessionBar offset clears the 56px mobile nav; main content drops its nav-height bottom padding in focus mode (no wasted space); icon touch targets >= 44px.
  - Verify: no overflow/overlap at 480px or during a session.

### E. Features / SAT depth (after the above)

- [x] **B26 — SAT readiness signal (honest, not a fake score)**
  - Files: [src/lib/satWeeklyProgress.ts](src/lib/satWeeklyProgress.ts), [src/features/stats/widgets/SatWeeklyProgressCard.tsx](src/features/stats/widgets/SatWeeklyProgressCard.tsx).
  - Done: `getSatReadinessSignal()` combines weekly consistency, diagnostic trend, due re-drills, and the countdown into a qualitative band (crunch / strong / on-track / building) — deliberately NOT a predicted score, since the in-app diagnostics are short samplers. Surfaced as a tag + line on the weekly card.
  - Verify: signal shifts sensibly (test-week, strong rhythm, building); 3 unit tests.

- [x] **B27 — Weak-skill weighting for Daily 5**
  - Files: [src/lib/satDailyQuiz.ts](src/lib/satDailyQuiz.ts).
  - Done: the Daily 5 now ranks SAT questions by overlap with your top logged-mistake categories (token match on node name/concepts + question), with a day-stable tiebreak for variety; degrades to a plain deterministic daily shuffle when no mistakes are logged. (Draft 2 diagnostic already builds from gaps.)
  - Verify: weak-category questions float to the top; determinism per day preserved; unit test added.

- [x] **B28 — Mistake -> spaced re-drill loop**
  - Files: new [src/lib/satDrillSchedule.ts](src/lib/satDrillSchedule.ts), [src/lib/satMicroDrills.ts](src/lib/satMicroDrills.ts), [src/features/sat/SatDrillPage.tsx](src/features/sat/SatDrillPage.tsx).
  - Done: drill page now targets the next category *due* for re-drill (most-missed, not drilled within ~2 days) and marks it drilled on completion so the rotation advances; due count feeds the readiness signal. New key `learnv2_sat_drill_log_v1` registered for backup.
  - Verify: top miss drills first, rotates after drilling, returns as due after the interval; 3 unit tests.

- [x] **B29 — Resolve dead LessonContent + exotic quiz types**
  - Files: removed `src/features/lesson/LessonContent.tsx`; [src/curriculum/types.ts](src/curriculum/types.ts).
  - Done: deleted the unused `LessonContent` component (was imported nowhere) and trimmed the never-used `code-completion`/`drag-and-drop` quiz schema (no data uses them; lint script doesn't reference them) down to the implemented multiple-choice shape.
  - Verify: build + lint + tsc green; no declared-but-unrendered fields remain.

- [x] **B30 — Targeted college/essay depth (SAT-first, low priority)**
  - Files: [src/components/StatusBar.tsx](src/components/StatusBar.tsx) reusing [src/lib/admissionsSummary.ts](src/lib/admissionsSummary.ts).
  - Done: an urgent college-deadline chip (overdue / due today / due tomorrow) now appears in the always-on desktop status bar, linking straight to the essay tracker / checklist — small, conditional, and only when something is actually urgent so it never competes with the SAT-first Today.
  - Verify: chip shows only for urgent deadlines and links correctly; no e2e/unit regressions.

---

## F. Finish pass (B31-B38) — done 2026-05-30

- [x] **B31** — lint to 0 warnings: documented the 4 intentional cache-buster `useMemo` deps (`entries`, `activityRevision`, `progressNodes` x2) instead of removing them (removal would cause stale UI).
- [x] **B32** — deleted 6 dead dashboard widgets (`SatTodayCard`, `DailyGoalStrip`, `DayNarrativeStrip`, `StudyIntentStrip`, `RecentStudyStrip`, `StudyBlockCard`); refreshed README + docs references.
- [x] **B33** — synced version to **2.6.0** across `package.json`, `src/lib/version.ts`, and the SW cache via `scripts/bump-version.mjs`.
- [x] **B34** — shared `useFocusTrap` hook + `Modal` shell (backdrop + role/aria + Escape + Tab trap + initial focus + focus restore); refactored ConfirmDialog / SessionCompleteModal / LevelUpModal / OnboardingModal onto it; trapped the CommandPalette.
- [x] **B35** — CommandPalette `role=listbox` + `aria-activedescendant` + input focus ring; OnboardingModal accessible step state + duplicate-id cleanup + roving-tabindex arrow-key options.
- [x] **B36** — quiz options use `--focus-ring`; AchievementToast 44px dismiss target; DailyChallengeCompact `aria-controls` + `aria-hidden` chevrons.
- [x] **B37** — bottom-stack z-index policy tokens (`--z-chrome` < `--z-action-bar` < `--z-overlay` < `--z-modal` < `--z-modal-top`) + offsets; fixed session-bar/quiz-footer/toast/SW-banner collisions and the focus-mode nav gap.
- [x] **B38** — unified the Today hero title scale via one `--text-hero` token (RightNowHero + ContinueHero).

### Post-B38 SAT + deploy (shipped on `main`)

- [x] **B39** — canonical `SatSkillId` taxonomy + skill-based Daily 5 / micro-drill matching + mistake picklist (`satSkills.ts`, `satSkillMatch.ts`, `satMistakeLog` skillId).
- [x] **B40** — skill mastery command center on SAT hub (`#skills`) + app version on Today footer / Settings / StatusBar.
- [x] **B41** — drill any skill (`/sat/drill?skill=`) from mastery rows + weakest-skill hero chip.
- [x] **B42** — Vercel Web Analytics + Speed Insights (prod-only SDK, SPA `route` for vitals, study custom events).
- [x] **B43a** — `npm run sat:coverage` / `sat:coverage:strict`; [`src/lib/satSkillCoverage.ts`](src/lib/satSkillCoverage.ts); gap-drill lint ≥5 MC.
- [x] **B43b–c** — SAT MC bank: all 21 teachable skills ≥5; st76–st80 gap drills ×5 each (v2.6.1 → 2.6.2).
- [x] **B44** — Pretest `skillId` + canonical breakdown; D1=24, D2=16, D3 retest bank; [`satPretestDraft1Extra.ts`](src/data/satPretestDraft1Extra.ts), [`satPretestDraft3.ts`](src/data/satPretestDraft3.ts).
- [x] **B45** — [`MobileStudyStrip`](src/components/MobileStudyStrip.tsx) in AppShell (mobile streak / minimum / SAT countdown).
- [x] **B46** — [`CHANGELOG.md`](CHANGELOG.md) + README link; version bump script sync documented.
- [x] **B47** — A11y pass: mobile strip `aria-label`s; native skill `Select` in mistake log; periodic Lighthouse/axe noted in health check.

## G. Desktop SAT phase (B48–B55) — done

- [x] **B48** — CI + `npm run doctor` run `curriculum:lint` and `sat:coverage:strict`; README live URL + `cd` note.
- [x] **B49** — [`satQuestionHistory.ts`](src/lib/satQuestionHistory.ts) + drill/Daily 5 deprioritize; backup registry key.
- [x] **B50** — Stretch target 8 MC/skill (`sat:coverage:stretch`); +34 MC via [`sat-stretch-additions.json`](src/curriculum/data/sat-stretch-additions.json).
- [x] **B51** — [`satPretestDraft3Extra.ts`](src/data/satPretestDraft3Extra.ts) (24 unique stems); tests vs Draft 1.
- [x] **B52** — Mastery uses latest Draft 1 or Draft 3 diagnostic; source subtitle on SAT hub.
- [x] **B53** — ⌘K: Daily 5, drill weakest, skill mastery; Draft 1 hidden when baseline done; Stats desktop weakest row.
- [x] **B54** — Pretest retest copy; draft tab labels; README study-first blurb (hub layout was already study-first).
- [x] **B55** — Desktop a11y checklist in Health check; drill-complete focus target.

## H. Post-desktop SAT (B56–B60) — done

- [x] **B56** — `getBlockingApplicationItem` on Today via `getSatDailyStudyCommand` (`college_blocking` kind); tomorrow tasks prefer blocking row.
- [x] **B57** — SAT gap/recommended lesson follow-up strip after mark complete ([`LessonPage`](src/features/lesson/LessonPage.tsx)).
- [x] **B58** — Git tag `v2.7.0` + GitHub Release from CHANGELOG.
- [x] **B59** — Mistake log top categories: drill link, lesson link, latest date copy.
- [x] **B60** — `satMicroDrills` rotation test + ⌘K → Daily 5 e2e.

## I. Anything planner + campus package (B61–B67) — done

- [x] **B61** — Application package page (`/campus/application?college=…`): college-grouped essays, shared checklist preview, do-this-first, links to full checklist/essays. Lib: [`applicationPackage.ts`](src/lib/applicationPackage.ts).
- [x] **B62** — `learnv2_colleges_v1` registry + Campus “Your schools” grid + B61 school deadline wire ([`colleges.ts`](src/lib/colleges.ts), [`CampusSchoolsSection.tsx`](src/features/campus/CampusSchoolsSection.tsx)).
- [x] **B63** — Week plan college rows link to application package (7d window, max 3, “+N more in Campus”).
- [x] **B64** — SAT drill queue by skill + `drilledAt` cooldown + SAT hub section ([`satDrillQueue.ts`](src/lib/satDrillQueue.ts)).
- [x] **B65** — Lock rules + tooltips on skill tree and track lessons ([`lockRules.ts`](src/lib/lockRules.ts)).
- [x] **B66** — Command palette: log mistake, start focus, open application package per school.
- [x] **B67** — Stats widgets: top mistake category bars + 14-day study minutes chart.

**Verify B61–B67:** Campus schools grid → application package per school → Week plan college links → SAT drill queue mark drilled → locked lesson tooltip → ⌘K campus/SAT actions → Stats mistake/time widgets → `npm run doctor`.

## J. Post-package polish (B68–B73)

- [x] **B68** — College-aware Today hero: `collegeName` + `blockerKind` on blocker; package CTA when school known; registry deadlines in urgent merge.
- [x] **B71** — Registry `notes` field (ED/EA/RD copy-only); Campus, package, week plan display.
- [x] **B69** — Drill queue card on Today (secondary; hidden during `college_blocking` ≤7d); 24h snooze.
- [x] **B70** — Daily 5 soft 2× weight toward top-3 drill-queue skills (deterministic).
- [x] **B72** — `/campus/print-summary` print-friendly admissions summary (`window.print`, no PDF lib).
- [x] **B73** — a11y + empty states on B61–B72 surfaces.

**Verify §J:** B68 package CTA from Today → B71 notes on cards → B69 drill card snooze → B70 Daily 5 stable → B72 print preview → B73 keyboard/axe → `npm run doctor`.

**What NOT to do next:** ED/EA/RD schema; essay detail route; 400 new SAT MCs; drill overrides college in 7d window; per-school progress %; browser-change backup detection; drill top-10 + filters; PDF library.

**PR checklist:** Preserves desktop-only / local-first / study-first?

---

## K. Study loop + safety (B74–B80)

- [x] **B74** — Study loop closure: Today hero rotation after Daily 5; session-complete SAT next-steps.
- [x] **B75** — Package inline essay status; college `submittedAt` / `archived` + Campus toggle.
- [x] **B80** — SAT date single-source on subject tree; notes helper + save/final toasts; week plan empty CTA.
- [x] **B76** — `readJsonSafe` + storage health panel; import overwrite confirmation.
- [x] **B77** — Mastery table ↔ drill queue cross-links on SAT hub.
- [x] **B78** — Stats mistake bars click-to-drill.
- [x] **B79** — Playwright e2e: college block, Daily 5 footnote, backup export, ⌘K, print smoke (drill cooldown e2e added in §L).

**Verify §K:** B74 hero after Daily 5 → B75 package status + archive → B80 countdown sync → B76 corrupt JSON warning → B77/B78 drill links → B79 e2e green → `npm run doctor`.

**What NOT to do next:** Graduated drill cooldown; Draft 2 promotion; ED/EA/RD schema; print layout polish batch; study intent driving Daily 5; ~400 new SAT MCs; browser backup detection; perf/bundle batch; drill overrides college ≤7d.

**PR checklist:** Preserves desktop-only / local-first / study-first?

---

## L. Polish + loop closure (B81–B86)

- [x] **B81** — Drill cooldown visible on SAT hub (and optional Today hint).
- [x] **B82** — Submitted school package banner; hide do-this-first; soften deadline.
- [x] **B83** — College focus session-complete next-steps.
- [x] **B84** — Post-SAT soft suppress for drill nudges + copy.
- [x] **B85** — Playwright e2e: import confirm, submitted package, cooldown, good shape, archive.
- [x] **B86** — Settings last-backup line + storage errors warning banner.

**Verify §L:** B81 cooled rows → B82 submitted package → B83 college modal → B84 past SAT date → B85 e2e green → B86 backup/errors UI → `npm run doctor`.

**What NOT to do next:** Graduated drill cooldown; Draft 2 promotion; ED/EA/RD schema; print layout polish batch; study intent driving Daily 5; ~400 new SAT MCs; browser backup detection; perf/bundle batch; drill overrides college ≤7d.

**PR checklist:** Preserves desktop-only / local-first / study-first?

---

## M. Polish + verify (B87–B92)

- [x] **B87** — Draft 3 retest nudge on SAT hub (+ optional daily study note).
- [x] **B88** — Campus school card essay final ratio badge.
- [x] **B89** — Good-shape hero streak support line.
- [x] **B90** — PWA update banner version copy + Settings update note.
- [x] **B91** — Playwright e2e: college session-complete, post-SAT, Draft 3 hub.
- [x] **B92** — Release v2.10.0.

**Verify §M:** B87 Draft 3 CTA → B88 essay badge → B89 streak line → B90 SW copy (manual) → B91 e2e green → `npm run doctor`.

**What NOT to do next:** Graduated drill cooldown; ED/EA/RD schema; print layout polish batch; study intent driving Daily 5; ~400 new SAT MCs; browser backup detection; perf/bundle batch; drill overrides college ≤7d.

**PR checklist:** Preserves desktop-only / local-first / study-first?

---

## N. Polish + intent (B93–B98)

- [x] **B93** — Draft 3 snooze 24h on SAT diagnostic section.
- [x] **B94** — Draft 3 completion summary (+ delta vs baseline) on hub.
- [x] **B95** — Study intent college → week plan prioritization.
- [x] **B96** — ⌘K Draft 3 retest when nudge eligible.
- [x] **B97** — Playwright e2e: essay badge, streak line, snooze, palette Draft 3.
- [x] **B98** — Release v2.11.0.

**Verify §N:** B93 snooze → B94 D3 summary → B95 college intent week plan → B96 ⌘K → B97 e2e green → `npm run doctor`.

**What NOT to do next:** Graduated drill cooldown; ED/EA/RD schema; print layout polish batch; study intent driving Daily 5; ~400 new SAT MCs; browser backup detection; perf/bundle batch; drill overrides college ≤7d.

**PR checklist:** Preserves desktop-only / local-first / study-first?

---

## O. Study intent closure (B99–B104)

- [x] **B99** — Study intent picker on Today + `STUDY_INTENT_UPDATED_EVENT` refresh.
- [x] **B100** — `prioritizeCatchUp` + optional `continueLesson` in week plan.
- [x] **B101** — Intent-aware week plan subtitle + empty-state CTAs.
- [x] **B102** — ⌘K “Focus today: …” actions.
- [x] **B103** — Playwright e2e: intent picker, college row, catch-up, palette.
- [x] **B104** — Release v2.12.0.

**Verify §O:** B99 picker → B100 catch-up row → B101 copy → B102 ⌘K → B103 e2e green → `npm run doctor`.

**What NOT to do next:** Study intent driving Daily 5; hero overrides from intent; graduated drill cooldown; ED/EA/RD schema; print layout polish batch; ~400 new SAT MCs; browser backup detection; perf/bundle batch; drill overrides college ≤7d.

**PR checklist:** Preserves desktop-only / local-first / study-first?

---

## P. Polish and fit (B105–B111)

- [x] **B105** — Today priority model for hero/week plan/secondary nudge coordination.
- [x] **B106** — Intent-aware hero fit for college focus and catch-up.
- [x] **B107** — Declutter Today secondary cards and empty sections.
- [x] **B108** — Week plan copy and row polish.
- [x] **B109** — ⌘K empty-query tiers; full search remains broad.
- [x] **B110** — College/Campus naming and docs truth pass.
- [x] **B111** — Focused tests + doctor/e2e verification.

**Verify §P:** B105 priority unit tests → B106 intent hero check → B107 no empty Due soon → B108 week copy → B109 ⌘K lighter empty state → B111 `npm run doctor` + `npm run test:e2e`.

**What NOT to do next:** Mobile redesign; backend/sync; ED/EA/RD schema; PDF library; bulk SAT MC authoring; study intent directly changing Daily 5 question selection.

**PR checklist:** Keeps the 100+ batch product surface, but makes Today/intent/week plan feel like one system?

---

## Q. Simple mode (B112–B115) — done

- [x] **B112** — `uiMode` preference (`full` | `simple`), migrate existing users to full, Settings card.
- [x] **B113** — Today + chrome: hide intent/minimum/challenge/drill strip; compact SAT hero; review dedup; week plan cap 3; 5-item sidebar; hide StatusBar/MobileStudyStrip.
- [x] **B114** — SAT hub study-loop only; College hub 3-link row in simple mode.
- [x] **B115** — Onboarding copy/CTA; tests; v2.12.1.

**Verify §Q:** Settings toggle → simple Today (hero + week plan) → simple SAT (today + mistakes + drill) → simple College (schools + 3 links) → Full restores dense UI → `npm run doctor`.

---

## R. Public slim app (B116) — done

- [x] **B116** — `VITE_APP_PROFILE=public`; foundation-only catalog; gate SAT/college UI leaks; v2.12.2.

**Verify §R:** `VITE_APP_PROFILE=public` build → no Set SAT date → no College nav → 3 subjects → foundation track only → `npm run doctor`.

---

## S. Private UI polish (B117–B140) — done

- [x] **B117** — Trading Lab token fix (`--danger`, `--bg-sunken`).
- [x] **B118** — Skill tree `coming_soon` status + shared `skillNodeStatus.ts`.
- [x] **B119** — Dynamic SAT track hero stats from enrolled track.
- [x] **B120** — Breadcrumb friendly subject names.
- [x] **B121** — Stats chart `role="img"` + `aria-label`.
- [x] **B122** — Subjects filter `aria-pressed` + search label.
- [x] **B123** — Skill tree zoom reset label; disabled nodes not `href="#"`.
- [x] **B124** — SAT `coming_soon` hero empty state in `satDailyStudy`.
- [x] **B125** — Remove dead `PlaceholderPage`.
- [x] **B126** — Page rhythm normalization (hub `lg` + `space-y-7`).
- [x] **B127** — Border token consolidation via shared `Field`/`Input`.
- [x] **B128** — Calculator forms use `Field` + `Input` focus ring.
- [x] **B129** — PageHeader divider policy in `docs/ui-ia-cutover.md`.
- [x] **B130** — Today dashboard cohesion (`lg` + `space-y-7`).
- [x] **B131** — Week plan row polish (inherits B126 rhythm).
- [x] **B132** — SAT mastery table column headers.
- [x] **B133** — SAT study surfaces aligned (`md` + `space-y-6`).
- [x] **B134** — College hub + checklist rhythm.
- [x] **B135** — Essay tracker + application package (unchanged affordances).
- [x] **B136** — Print summary CSS polish.
- [x] **B137** — Stats section rhythm; analytics collapsed by default.
- [x] **B138** — Lesson/quiz/notes focus-shell spacing (`space-y-6`, `pt-2`).
- [x] **B139** — Author tools collapsed (Settings drafts, SAT gap manifest).
- [x] **B140** — E2E `b117-s.spec.ts` + release v2.13.0.

**Verify §S:** Trading Lab tokens → skill tree Coming soon → SAT hero track stats → breadcrumb names → chart a11y → `npm run doctor` + `npm run test:e2e`.

**What NOT to do next:** Mobile redesign; backend/sync; bulk SAT MC authoring; study intent driving Daily 5.

---

## T. Mastery and stats depth (B141–B148) — done

- [x] **B141** — Mastery row scanability — align Sec/Skill/Signals/Action columns on `md+`.
  - Files: [SatSkillMasterySection.tsx](src/features/sat/SatSkillMasterySection.tsx).
  - Verify: `/subjects/sat-prep#skills` rows line up with header row.

- [x] **B142** — Weakness sparkline data — `getSkillTrend(skillId)` from mistakes + diagnostic history.
  - Files: [satSkillMastery.ts](src/lib/satSkillMastery.ts).
  - Verify: unit test with mock mistakes returns trend points.

- [x] **B143** — Sparkline UI in mastery rows (SVG, `prefers-reduced-motion` fallback).
  - Files: [SatSkillMasterySection.tsx](src/features/sat/SatSkillMasterySection.tsx).
  - Verify: sparkline when ≥2 points; hidden under reduced motion.

- [x] **B144** — Stats mistake bars → drill deep-link audit (`?skill=` on every bar).
  - Files: [MistakeCategoriesBars.tsx](src/features/stats/widgets/MistakeCategoriesBars.tsx), [StatsPage.tsx](src/features/stats/StatsPage.tsx).
  - Verify: click bar on `/stats` → drill with skill param.

- [x] **B145** — Stats "Deeper analytics" collapsed by default + summary line.
  - Files: [StatsPage.tsx](src/features/stats/StatsPage.tsx).
  - Verify: section collapsed on load; expand works.

- [x] **B146** — SAT hub weakest-skill chip + drill CTA matches mastery table.
  - Files: [SubjectDetailPage.tsx](src/features/subjects/SubjectDetailPage.tsx).
  - Verify: hero "Drill it" targets same skill as mastery weakest row.

- [x] **B147** — Unit tests for trend + weakness ranking edge cases.
  - Files: [satSkillMastery.test.ts](src/lib/satSkillMastery.test.ts).
  - Verify: `npm test` green.

- [x] **B148** — E2E `e2e/b141-t.spec.ts` — mastery headers + stats a11y regression.
  - Verify: `npm run test:e2e` green. Release **v2.14.0**.

**Verify §T:** mastery sparklines → stats drill-through → `npm run doctor` + e2e.

---

## U. Campus and print polish (B149–B156) — done

- [x] **B149** — Print summary `@page` margins; avoid orphaned essay rows.
  - Files: [CampusPrintSummaryPage.tsx](src/features/campus/CampusPrintSummaryPage.tsx).
  - Verify: print preview — no clipped headers mid-page.

- [x] **B150** — Print summary school table column widths + page-break rules.
  - Verify: multi-school export prints cleanly.

- [x] **B151** — Campus submitted/archived school card states clearer.
  - Files: [CampusServicesPage.tsx](src/features/campus/CampusServicesPage.tsx).
  - Verify: toggle archived; submitted badge readable.

- [x] **B152** — Application package essay status row hierarchy.
  - Files: [ApplicationPackagePage.tsx](src/features/campus/ApplicationPackagePage.tsx).
  - Verify: package page scannable at a glance.

- [x] **B153** — Essay tracker final/submitted ratio badge polish.
  - Verify: badge matches package status.

- [x] **B154** — Week plan college package links when blocking ≤7d.
  - Files: [WeekPlanCard.tsx](src/features/dashboard/widgets/WeekPlanCard.tsx), [weekPlan.ts](src/lib/weekPlan.ts).
  - Verify: college deadline row shows package CTA.

- [x] **B155** — Print summary discoverability from package (≤2 clicks).
  - Verify: reach `/campus/print-summary` from package.

- [x] **B156** — E2E `e2e/b149-u.spec.ts` campus print smoke.
  - Verify: e2e green. Release **v2.14.1**.

**Verify §U:** campus print preview + package flow → e2e.

---

## V. Cross-tab sync (B157–B162) — done

- [x] **B157** — `storage` event listener for external `localStorage` writes.
  - Files: new [crossTabSync.ts](src/lib/crossTabSync.ts).
  - Verify: unit test with mocked storage event.

- [x] **B158** — Rehydrate progress + preferences on cross-tab change.
  - Files: [progress.ts](src/stores/progress.ts), [preferences.ts](src/stores/preferences.ts).
  - Verify: Tab A completes lesson; Tab B Today updates without reload.

- [x] **B159** — Wire cross-tab into `notifyDataUpdated()` / dashboard widgets.
  - Files: [dataSync.ts](src/lib/dataSync.ts), [DashboardPage.tsx](src/features/dashboard/DashboardPage.tsx).
  - Verify: week plan strip updates cross-tab.

- [x] **B160** — Debounce + ignore self-origin writes (no feedback loop).
  - Verify: manual two-tab test — no infinite rehydrate.

- [x] **B161** — Settings note: multiple tabs sync on focus.
  - Files: [SettingsPage.tsx](src/features/settings/SettingsPage.tsx).
  - Verify: copy visible in Local data section.

- [x] **B162** — E2E two-context Playwright test.
  - Files: `e2e/b157-v.spec.ts`.
  - Verify: e2e green. Release **v2.14.2**.

**Verify §V:** two browser tabs — lesson complete propagates.

---

## W. Data safety + keyboard (B163–B168) — done

- [x] **B163** — Import partial key set — report skipped keys clearly.
  - Files: [backupFormat.ts](src/lib/backupFormat.ts), Settings import UI.
  - Verify: import missing `learnv2_progress` → warning.

- [x] **B164** — Import version mismatch messaging.
  - Verify: test v2 backup into v2.13 app.

- [x] **B165** — Corrupt single key quarantine without wiping siblings.
  - Files: [storageJson.ts](src/lib/storageJson.ts).
  - Verify: corrupt preferences; progress intact.

- [x] **B166** — Export includes `exportedAt` timestamp.
  - Verify: export JSON has `exportedAt`.

- [x] **B167** — SAT skill tree keyboard roving tabindex + Enter.
  - Files: [SubjectDetailPage.tsx](src/features/subjects/SubjectDetailPage.tsx).
  - Verify: keyboard navigate 3 nodes.

- [x] **B168** — ⌘K keyboard regression e2e.
  - Verify: e2e green. Release **v2.14.3**.

**Verify §W:** backup round-trip edge cases + keyboard SAT tree.

---

## X. Integration tests (B169–B172) — done

- [x] **B169** — SAT loop e2e: hub → mistake → drill weakest.
- [x] **B170** — College blocking e2e: deadline ≤7d → package CTA, drill hidden.
- [x] **B171** — Integration test: mastery + drill schedule after diagnostic.
- [x] **B172** — Release v2.15.0 + desktop a11y spot-check.

**Verify §X:** `npm run doctor` + full e2e + manual 4-route keyboard pass.

---

## Y. OSS / ship confidence (B173–B184) — done

- [x] **B173** — Dedicated ⌘K keyboard e2e (closes B168 gap).
  - Files: new `e2e/b173-y.spec.ts`.
  - Steps: `ControlOrMeta+K` toggle; ArrowDown/ArrowUp change `aria-activedescendant`; Enter navigates; Escape closes with focus restore to trigger.
  - Verify: `npm run test:e2e -- e2e/b173-y.spec.ts` green.

- [x] **B174** — Integration test: diagnostic → mastery + drill schedule (closes B171 gap).
  - Files: new `src/lib/satDiagnosticIntegration.test.ts`.
  - Steps: complete Draft 1 → `getSatSkillMastery` shows diagnostic on weak skill; log mistake → `getNextDrillCategory` targets same skill.
  - Verify: `npm test -- satDiagnosticIntegration` green.

- [x] **B175** — Two-build npm scripts + Playwright profile split.
  - Files: [package.json](package.json), [playwright.config.ts](playwright.config.ts).
  - Steps: add `build:public`, `test:e2e:public`; `PLAYWRIGHT_PROFILE=public` runs `*.public.spec.ts` against public build.
  - Verify: `npm run build:public` + `npm run test:e2e:public` green.

- [x] **B176** — Public profile e2e smoke.
  - Files: `e2e/public-profile.public.spec.ts`.
  - Steps: no SAT/College nav; `/sat/*` redirects home; Settings has daily goal only; subjects = math/cs/probability.
  - Verify: `npm run test:e2e:public` green.

- [x] **B177** — PWA smoke e2e (full build).
  - Files: `e2e/pwa.spec.ts`.
  - Steps: manifest link present; service worker registers on production preview.
  - Verify: `npm run test:e2e -- e2e/pwa.spec.ts` green.

- [x] **B178** — gitleaks in CI.
  - Files: [.github/workflows/ci.yml](.github/workflows/ci.yml), `.gitleaks.toml`.
  - Steps: scan on push/PR; allowlist `.env.example` placeholders.
  - Verify: `gitleaks detect --source . --config .gitleaks.toml` exits 0 locally.

- [x] **B179** — trufflehog in CI.
  - Files: [.github/workflows/ci.yml](.github/workflows/ci.yml).
  - Steps: verified-secrets scan on full history; non-blocking on example keys only.
  - Verify: CI `secrets` job green.

- [x] **B180** — README two-build docs.
  - Files: [README.md](README.md).
  - Steps: document full vs `VITE_APP_PROFILE=public` builds, commands, and what each deploy exposes.
  - Verify: README mentions `build:public` and profile matrix.

- [x] **B181** — learnv2-public sync script + handoff update.
  - Files: `scripts/sync-public-repo.mjs`, [docs/session-handoff-public-slim-2026-06.md](docs/session-handoff-public-slim-2026-06.md).
  - Steps: push current HEAD to `public` remote on a dated `sync/*` branch for PR; document workflow.
  - Verify: `node scripts/sync-public-repo.mjs --dry-run` prints branch + PR instructions.

- [x] **B182** — CI: public build + public e2e job.
  - Files: [.github/workflows/ci.yml](.github/workflows/ci.yml).
  - Steps: `npm run build:public` in doctor or separate job; `npm run test:e2e:public` in e2e job.
  - Verify: CI matrix green.

- [x] **B183** — CHANGELOG §Y entry.
  - Files: [CHANGELOG.md](CHANGELOG.md).
  - Verify: Unreleased section documents B173–B182.

- [x] **B184** — Release v2.16.0 + desktop a11y spot-check.
  - Verify: `npm run doctor` + `npm run test:e2e` + `npm run test:e2e:public` green.

**Verify §Y:** two-build e2e (full + public) → secret scanners in CI → README/sync docs → v2.16.0.

**Deferred (§AA+):** learnv2-public SAT/college asset strip; mobile status row; stretch 10 MC bulk authoring.

---

## Z. Reliability and data safety (B185–B200) — done

- [x] **B185** — Cross-tab sync debounce unit tests (`crossTabSync.test.ts`).
- [x] **B186** — Cross-tab refresh after backup import (`broadcastStorageChange` on import).
- [x] **B187** — Malformed backup JSON aborts with zero writes.
- [x] **B188** — Atomic restore: validate all keys before any `setItem`.
- [x] **B189** — Import quota failure handling with partial `importReport`.
- [x] **B190** — Import report formatter + Settings inline summary (`backupImportSummary.ts`).
- [x] **B191** — Unsupported key error before any write (`isKnownStorageKey`).
- [x] **B192** — SAT mastery rows keyboard roving tabindex (ArrowUp/Down).
- [x] **B193** — SAT mastery Home/End keyboard.
- [x] **B194** — SAT mastery Escape restores `#skills` section focus.
- [x] **B195** — Command palette public profile unit test (`commandPaletteProfile.ts`).
- [x] **B196** — ComponentErrorBoundary export uses `downloadManagedBackupFile` / `exportManagedStorage`.
- [x] **B197** — `readJsonSafe` quarantine test matrix expansion.
- [x] **B198** — `npm run doctor` includes `build:public`.
- [x] **B199** — CHANGELOG §Z entry.
- [x] **B200** — Release **v2.17.0** + desktop a11y spot-check.

**Verify §Z:** `npm run doctor` + crossTab/backup unit suites + `test:e2e:all` + keyboard on `/subjects/sat-prep#skills` and ⌘K.

---

## AA. Study loop depth (B201–B216) — done

- [x] **B201** — E2E: Today drill queue card → `/sat/drill?skill=`.
- [x] **B202** — E2E: Draft 3 snooze then hub nudge resurface.
- [x] **B203** — E2E: stats mistake bars click-through to drill.
- [x] **B204** — Integration: mistake triage → drill schedule (`satMistakeDrillIntegration.test.ts`).
- [x] **B205** — Unit: `todayPriority` public profile gates (`todayPriority.public.test.ts`).
- [x] **B206** — E2E: mastery Drill link with `?skill=` param.
- [x] **B207** — E2E: week plan college row → application package.
- [x] **B208** — Integration: urgent admissions → Today priority (`todayAdmissionsIntegration.test.ts`).
- [x] **B209** — E2E: SAT recommended lessons card → lesson route.
- [x] **B210** — E2E: in-progress Draft 1 resume CTA on SAT hub.
- [x] **B211** — E2E: SAT hub drill queue section starts drill.
- [x] **B212** — E2E: SAT focus complete modal drill CTA.
- [x] **B213** — Integration: micro-drill weak-skill ranking (`satMicroDrillIntegration.test.ts`).
- [x] **B214** — E2E: campus print summary minimal seed (school + generated date).
- [x] **B215** — CHANGELOG §AA entry.
- [x] **B216** — Arc AA verification gate (`doctor` + `test:e2e:all`).

**Verify §AA:** `npm run doctor` + `test:e2e:all` + integration suites (`satMistakeDrillIntegration`, `todayPriority`, `todayAdmissionsIntegration`, `satMicroDrillIntegration`).

---

## AB. Public OSS and ship confidence (B217–B232) — done

- [x] **B217** — `scripts/public-strip-paths.txt` + strip step in sync worktree.
- [x] **B218** — `npm run build:public` validation in sync worktree before push.
- [x] **B219** — Profile-aware PWA manifest (Vite `closeBundle` hook).
- [x] **B220** — README screenshots + `scripts/capture-readme-shots.mjs`.
- [x] **B221** — CONTRIBUTING two-build matrix.
- [x] **B222** — Public e2e: stats omits SAT widgets.
- [x] **B223** — `e2e/pwa.public.spec.ts` for public build.
- [x] **B224** — CI Playwright browser cache.
- [x] **B225** — CI parallel `e2e-full` + `e2e-public` jobs.
- [x] **B226** — Stale `sync/*` branch cleanup docs.
- [x] **B227** — Sync PR body template in `sync-public-repo.mjs`.
- [x] **B228** — SECURITY.md CI scanner section.
- [x] **B229** — `docs/public-asset-strip.md` inventory.
- [x] **B230** — Doctor / BATCHES health check alignment.
- [x] **B231** — CHANGELOG §AB entry.
- [x] **B232** — Release **v2.18.0** + learnv2-public sync.

**Verify §AB:** `npm run doctor` + `test:e2e:all` + `node scripts/sync-public-repo.mjs --dry-run`.

---

## AC. Reliability breadth (B233–B241) — done

- [x] **B233** — Cross-tab domain refresh (SAT/college/activity).
- [x] **B234** — Cross-tab UI e2e (`b234-ac.spec.ts`).
- [x] **B235** — `storageErrors.test.ts`.
- [x] **B236** — Backup registry completeness test.
- [x] **B237** — Quiz-progress prefix round-trip.
- [x] **B238** — Admissions import e2e.
- [x] **B239** — `ImportOverwriteConfirm` render test.
- [x] **B240** — Backup overdue nudge e2e.
- [x] **B241** — Arc gate (folded into v2.20.0).

## AD. Study loop depth (B242–B248) — done

- [x] **B242–B247** — Today drill hero, gap strip, mistake→drill, Draft 3 summary, review smoke, simple mode e2e.
- [x] **B248** — Draft 3 diagnostic integration test.

## AE. OSS / ship confidence (B249–B254) — done

- [x] **B249–B250** — PWA update-banner e2e (full + public).
- [x] **B251** — Sync runs `test:e2e:public` in worktree.
- [x] **B252** — `doctor:public` in BATCHES + CONTRIBUTING.
- [x] **B253** — Public backup + ⌘K e2e.
- [x] **B254** — ROADMAP hygiene + **v2.20.0** + public sync.

---

## Future ideas (after B254)

- **Stretch 10 MC/skill** — `sat:coverage:stretch` is green; defer bulk authoring.
- Print CSS polish; mastery sparklines / table redesign; compact mobile status row.

## Session log

Append newest at the top. Format: `YYYY-MM-DD — batches — notes`.

- 2026-06-15 — B233–B254 — §AC–§AE: cross-tab domain refresh, storage/backup tests, study-loop e2e (B242–B247), PWA update e2e, sync e2e:public gate, public ⌘K/backup e2e, **v2.20.0**. 79 e2e (69 full + 10 public, 2 skipped SW register), doctor green.
- 2026-06-15 — f8c5c51 — Public OSS hardening: `doctor:public`, CI profile branch, transcript gates, curriculum-lint parent refs.
- 2026-06-14 — B217–B232 — §AB complete: public strip + sync validation, profile manifest, README shots, CONTRIBUTING matrix, public stats/PWA e2e, CI split+cache, **v2.18.0**. 66 e2e (58 full + 8 public), doctor green.
- 2026-06-14 — B185–B191 — §Z Day 1: `crossTabSync.test.ts` (debounce/idempotent/broadcast), `broadcastStorageChange` on import, atomic backup validate-before-write + malformed/quota/unknown-key tests, `backupImportSummary` + Settings inline import panel. Doctor green.
- 2026-06-14 — B173–B184 — OSS/ship confidence: ⌘K e2e, diagnostic→mastery integration test, two-build e2e (full+public), PWA SW fix + smoke, gitleaks/trufflehog CI, README two-profile docs, sync-public-repo script, v2.16.0. 48 full + 4 public e2e, doctor green.
- 2026-06-14 — B141–B172 — Study-loop depth: mastery sparklines, campus/print polish, cross-tab sync, backup edges, integration e2e, v2.15.0. Manual smoke: SAT hub, Stats, Campus print, Settings — green.
- 2026-06-14 — B116 — Public app profile: math/CS/probability only; no SAT or college leaks. v2.12.2.
- 2026-06-14 — B112–B115 — Simple mode Settings toggle; calmer Today/SAT/College; onboarding CTA to Today. v2.12.1.
- 2026-05-31 — B105–B111 — Today priority model, intent-aware hero fit, less crowded Today, week plan copy, lighter ⌘K, naming/docs truth, focused tests.
- 2026-05-30 — B99–B104 — Study intent picker, catch-up week plan, intent copy/CTAs, ⌘K focus, e2e. v2.12.0.
- 2026-05-30 — B93–B98 — Draft 3 snooze/summary, college intent week plan, ⌘K Draft 3, e2e polish. v2.11.0.
- 2026-05-30 — B87–B92 — Draft 3 hub nudge, campus essay badge, good-shape streak, PWA copy, e2e B83/B84 gaps. v2.10.0.
- 2026-05-30 — B74–B80 — Study loop hero overlays, package essay status + submit/archive, `readJsonSafe` + import confirm, mastery/drill links, stats click-to-drill, SAT date sync, e2e extension. v2.8.0.
- 2026-05-31 — B68–B73 — College-aware Today hero, registry notes, drill queue Today card, Daily 5 queue weighting, print summary, a11y sweep. v2.7.3.
- 2026-05-31 — B62–B67 — College registry, week plan package links, drill queue, lock tooltips, palette actions, stats widgets. v2.7.2.
- 2026-05-31 — B61 — Application package per college; Anything planner + UI iteration docs. v2.7.2.
- 2026-05-31 — B56–B60 — College blocking on Today; gap lesson follow-up; mistake triage drill links; rotation test + ⌘K e2e; gh release v2.7.0. v2.7.1.
- 2026-05-31 — B48–B55 — Desktop SAT: question rotation, 8 MC stretch bank, unique Draft 3, mastery D1/D3, ⌘K shortcuts, a11y checklist. v2.7.0.
- 2026-05-31 — B43–B47 — SAT coverage + diagnostics + mobile strip. `sat:coverage:strict` green (21 skills ≥5 MC; st76–st80 ×5). Expanded sat-prep.json (+~50 MC). Pretest: skillId scoring, D1=24, D2=16, D3 bank. MobileStudyStrip. CHANGELOG.md. v2.6.2. 328 unit tests + 8 e2e, doctor green.
- 2026-05-31 — B42 — Vercel Analytics + Speed Insights: `@vercel/analytics` + `@vercel/speed-insights`, `VercelObservability` in `App.tsx`, `trackStudyEvent` for Daily 5 / drill / minimum met / backup export. Deploy `822675c` READY on production. 324 unit tests, doctor green.
- 2026-05-30 — B41 — Drill any skill: `skillTargetSummary`, `?skill=` on `SatDrillPage`, per-row Drill on mastery, weakest chip on SAT hero. 321 unit tests + 8 e2e green.
- 2026-05-30 — B40 — Skill mastery section + version surfacing (`formatAppVersion` on Today/Settings/StatusBar). 318 unit tests green.
- 2026-05-30 — Deploy + SAT skill matching (B39) — Shipped v2.6.0 to Vercel (PR #2 merged to `main`; added `vercel.json` SPA rewrite; removed the broken GitHub Pages workflow). Live at https://learnv2-tau.vercel.app, auto-deploys on push to `main`. Then added a canonical SAT skill taxonomy (`src/lib/satSkills.ts`: `SatSkillId` + `SAT_SKILLS` + 80-node map + free-text alias resolver), made mistake logging a section-filtered skill picklist (`skillId` on entries; legacy free-text categories auto-resolve), and rewrote Daily 5 + micro-drill selection to rank by nodeId > skillId > domain > section (`src/lib/satSkillMatch.ts`) with token overlap as a fallback, MC filter + dedupe, and a thin-skill hint. Triage + drill schedule now key on `skillId` so "comma / commas / Comma splice" merge. Added satSkills/satSkillMatch/satMicroDrills tests; updated satDrillSchedule tests. Result: 314 unit tests + 8 e2e, lint 0 warnings, tsc + build clean.
- 2026-05-30 — B31-B38 — Finish pass: cleanup, accessibility, UI polish. Pushed the 3 prior commits. Lint to 0 warnings (documented intentional cache-buster useMemo deps). Deleted 6 dead dashboard widgets + refreshed README/docs. Synced version to 2.6.0 (package.json + version.ts + SW cache via bump-version.mjs). New `useFocusTrap` hook + shared `Modal` shell (Escape + Tab trap + initial focus + restore) adopted by ConfirmDialog/SessionCompleteModal/LevelUpModal/OnboardingModal; CommandPalette trapped + `role=listbox`/`aria-activedescendant`/input ring; OnboardingModal step a11y + roving-tabindex options. Quiz `--focus-ring`, toast 44px dismiss, DailyChallengeCompact `aria-controls`. Bottom-stack z-index policy tokens + offsets (fixed session/quiz/toast/banner collisions + focus-mode gap). Unified Today hero scale (`--text-hero`). Added Modal SSR render test + a Playwright keyboard/focus-trap e2e. Result: 305 unit tests + 8 e2e, lint 0 warnings, tsc + build clean. Released v2.6.0.
- 2026-05-29 — B21-B30 — A11y + UI polish pass and SAT-depth features (backlog complete). Ran a read-only Composer 2.5 UI/a11y audit in parallel, then implemented: SessionBar overlap fix (clears mobile nav + desktop status bar) + 44px touch targets; contrast sweep (small `text-subtle` body copy -> `text-muted` across StatusBar/Today/heroes/reminders); shared `useEscapeKey` hook + Escape/backdrop dismissal + initial focus on ConfirmDialog/SessionCompleteModal/LevelUpModal; Button `focus-visible` ring; quiz progressbar + StatusBar segment + nav review-badge `aria-label`s; `aria-pressed` on reminder toggles; robust `prefers-reduced-motion` reset; focus-mode mobile padding. Features: honest SAT readiness signal (B26), weak-category weighting for the Daily 5 (B27), spaced mistake re-drill schedule (B28, new `satDrillSchedule.ts`), removed dead `LessonContent` + trimmed exotic quiz schema (B29), urgent college-deadline chip in the status bar (B30). Result: 303 unit tests + 7 e2e, lint 0 errors, build green.
- 2026-05-29 — B11-B20 — Ops + testing + start of UI pass. Pinned runtime (engines >=20, .nvmrc 22); `npm run doctor`; fixed PWA under sub-path (relative manifest/icon links, scope-relative SW precache, cool-slate theme colors) and verified the /learnv2/ base build; README "install as app" + "update the app" notes; CI workflow (lint+test+build on PRs); unit tests for focusSession/satCountdown/satWeeklyProgress; render smoke tests for StatusBar/RightNowHero/TodayMinimumStrip/RemindersSettingsCard/SessionBar/SessionCompleteModal; Playwright e2e flows (theme, session ritual, Daily 5, settings goal/date, export) — all 7 green via reducedMotion + onboarding seed; guarded focus-mode DOM access for SSR/tests; contrast bump on --text-subtle (both themes) + deepened the lightest subject accents for light mode. Result: 296 unit tests + 7 e2e, lint 0 errors, build green.
- 2026-05-29 — B01-B10 — Reliability + data-safety + ops pass. storageSafety.ts (write/quota failure tracking + StorageHealthPanel warning + corrupt-data quarantine on rehydrate via safe persist storage on progress + preferences). Backup hardened (registry entries + ephemeral exclusion + export/round-trip tests). Auto-backup nudge (backupReminder.ts + Settings prompt). Error boundary recovery (export-backup + reload) + route-level boundary. Removed synthetic sat-daily/sat-drill node pollution (Quiz persistAttempt=false + rehydrate strip). Reminder honesty (Settings test button, last-fired, tab-open note) + cross-midnight 12h activity guard. UTC day convention documented. subjectId now tagged on lesson/quiz completion -> accurate SAT weekly stats. README "update the app" note. Result: 278 tests, lint 0 errors, build green.
- 2026-05-29 — system created — BATCHES.md + `.cursor/rules/batches.mdc` + README quickstart added. Phases 1-5 of the SAT daily-driver shipped in `a6ca7ec`.

---

## Known issues / debug

- Reminders fire **only while a Learn v2 browser tab is open** (no push server) — by design for the local-only model; now stated in Settings (B07) and guarded against cross-midnight false nags (B08).
- Daily 5 / drill node-record pollution is fixed (B06): they no longer persist a node (`persistAttempt=false`) and any legacy `sat-daily-*` / `sat-drill-*` node entries are stripped on rehydrate. Their per-day quiz-progress keys clear on finish.
- Version is synced at **2.20.0** across `package.json`, `src/lib/version.ts`, and the SW cache; use `node scripts/bump-version.mjs patch|minor|set X.Y.Z` for the next release so all three stay in lockstep.
- Lint is at **0 warnings** (B31). The 4 former `exhaustive-deps` warnings were intentional cache-busters and are now documented with scoped `eslint-disable` + reason comments — do not "fix" them by removing the dep (that reintroduces stale UI).
- Dialogs share the `Modal` shell (B34): Escape + backdrop + Tab focus trap + initial focus + focus restore. New dialogs should use `Modal` (or `useFocusTrap`) rather than hand-rolling an overlay.
- Bottom-stack layering is governed by the `--z-*` tokens in `index.css` (B37); keep new fixed bottom elements on that scale.
- StatusBar is desktop-only (`hidden md:flex`); on phones the Today minimum strip is the accountability surface — see "Future ideas" (compact mobile status row).
- e2e (`npm run test:e2e`) runs against a clean `npm run preview` build with `reducedMotion: reduce`; tests seed `onboardingCompleted` so the first-run modal doesn't block clicks.
