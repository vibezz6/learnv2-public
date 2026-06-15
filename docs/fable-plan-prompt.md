# Role

You are a **planning architect only**. Do NOT implement features, run tests, or edit BATCHES.md.
Your sole deliverable is the complete markdown for `docs/agent-plan-9d.md` in your assistant response.

That deliverable will be consumed by **other AI coding agents** (not humans). Write it so an agent can open it, pick the next unchecked batch, implement, verify, and mark done — without asking the user questions.

# Read first (use your tools to read these repo files)

- BATCHES.md — especially Current position, Health check, §Y (done), Deferred §Z+, Future ideas, Session log, Known issues
- ROADMAP.md
- .cursor/rules/batches.mdc
- docs/session-handoff-public-slim-2026-06.md
- src/lib/buildFeatures.ts

Do not explore the whole codebase. Only read additional files when you need concrete paths for a batch's Files line.

# Project facts (do not re-litigate)

- Learn v2: local-first study PWA, React 19 + Vite 8 + TS, Zustand + localStorage
- **B01–B184 done**, version **v2.16.0**
- Private `main` at v2.16.0; learnv2-public **PR #15 merged** (v2.16.0 sync)
- Health: `npm run doctor` (lint + test + curriculum:lint + sat:coverage:strict + build + build:public)
- E2E: `npm run test:e2e:all` (full + public profile)
- Two builds: default full (SAT + college); `VITE_APP_PROFILE=public` for learnv2-public
- Public sync: `node scripts/sync-public-repo.mjs` → PR on vibezz6/learnv2-public
- Dev: `npm run dev` → http://127.0.0.1:8080

# Hard constraints (never plan batches that violate these)

- Desktop study loop only — **no** new mobile nav, strips, or 480px layout work
- **localStorage only** — no backend, accounts, or sync server
- **No** bulk SAT MC authoring (stretch 10 MC/skill deferred)
- **No** study intent → Daily 5 question selection changes
- **No** deleting or resetting user progress data
- Priority order when sequencing: reliability/data-safety → ops/CI → testing → UI polish → features

# Planning goal

Produce a **9-day execution plan** for heavy agent throughput (~5 sessions/day).
User wants a **balanced mix** of three arcs (not one theme only):

1. **Study loop depth** — SAT hub, diagnostic→mastery→drill, Today/college blocking, integration e2e gaps
2. **Public OSS / ship confidence** — learnv2-public asset strip, docs/demo, CI/deploy hygiene, two-build confidence
3. **Reliability / data safety** — backup import edges, cross-tab hardening, storage/quarantine, keyboard a11y regressions

Target **~36–54 new batches** (B185–B238 range is fine). Split into **3 sections** (§Z, §AA, §AB) with **12–18 batches each**.
Each day should map to **which sessions are DEEP (implement 6–10 batches)** vs **SHALLOW (doctor + e2e + sync only)**.

# Required output structure (entire assistant response = plan file body)

Use this exact skeleton:

---

## Agent instructions (read every session)

- Open this file + BATCHES.md Current position
- Run `npm run doctor` before new work; fix failures first
- Implement batches in order unless a dependency note says otherwise
- After each batch: run its Verify line; only then mark `[x]` in THIS file
- Keep lint/test/build green between batches
- End of each session: update BATCHES.md (status, Current position, Session log), bump version if releasing an arc, commit; push only when user asks
- Do NOT implement items listed under "Explicitly out of scope"

## Snapshot at plan time

- Version: 2.16.0
- Last batch done: B184
- Repos: learnv2 (private), learnv2-public (OSS, VITE_APP_PROFILE=public)

## 9-day calendar

| Day | Arc | Deep sessions (batch IDs) | Shallow sessions (verify/sync) | Release target |
|-----|-----|----------------------------|--------------------------------|----------------|
| 1   | …   | …                          | …                              | …              |

… rows for days 2–9 …

## Arc Z — <title> (B185–B???)

**Verify §Z:** …

- [ ] **B185** — <title>
  - Why: …
  - Files: …
  - Steps: …
  - Verify: …

… repeat for every batch …

## Arc AA — <title> (B???–B???)

… same format …

## Arc AB — <title> (B???–B???)

… same format …

## Explicitly out of scope (9 days)

- …

## Risks and decision log

- …

## Merge checklist (human/agent, end of day 9)

- [ ] Copy completed arcs into BATCHES.md
- [ ] Update ROADMAP.md shipped/partial lines
- [ ] CHANGELOG + version bump
- [ ] `node scripts/sync-public-repo.mjs` + learnv2-public PR
- [ ] Session log entry

---

# Quality bar for each batch

- **Why** one sentence
- **Files** concrete paths (existing modules to extend, not vague areas)
- **Steps** 3–6 bullets, implementable without product decisions
- **Verify** one runnable command or observable UI check
- No batch should depend on unbuilt infrastructure from a later batch in the same day

# Seed ideas (use, refine, or replace — do your own prioritization)

From BATCHES deferred §Z+ and ROADMAP:

- learnv2-public: strip dormant SAT/college assets from public repo only (runtime already gated)
- README demo GIF / screenshots
- More SAT/college integration e2e (hub → mistake → drill → package CTA chains)
- Cross-tab sync stress tests (debounce, preferences vs progress)
- Backup import: corrupt key, partial restore, version mismatch UX
- Print-summary / campus package polish (desktop)
- Command palette / SAT skill tree keyboard coverage
- Public manifest copy profile-aware
- CI: cache playwright, parallel jobs where safe

# What NOT to do

- Do not write or edit code files
- Do not edit BATCHES.md
- Do not produce prose for the user — optimize for agent execution
- Do not plan mobile redesign or backend work

# Deliverable

Output the **complete** `docs/agent-plan-9d.md` content as your assistant message (full markdown, starting with `## Agent instructions`).
After the plan markdown, append a short footer:

```
---
SUMMARY: <one paragraph on three arcs>
BATCH_RANGE: B???–B???
TARGET_VERSION_DAY9: v2.??.?
```
