# Public asset strip (learnv2-public sync only)

When syncing private **learnv2** to [learnv2-public](https://github.com/vibezz6/learnv2-public), `scripts/sync-public-repo.mjs` removes dormant paths listed in [`scripts/public-strip-paths.txt`](../scripts/public-strip-paths.txt) **from the sync worktree only**. Private `main` always keeps full SAT/college sources.

## Why strip?

The public deploy sets `VITE_APP_PROFILE=public`. SAT and college surfaces are **runtime-gated** via [`src/lib/buildFeatures.ts`](../src/lib/buildFeatures.ts) (`includeSat`, `includeCollege`, `isSubjectAllowed`). Stripping shrinks the OSS repo and removes full-profile Playwright specs that do not apply to the public build.

## What gets stripped

| Path | Reason |
|------|--------|
| `src/curriculum/data/sat-prep.json` | Large curriculum JSON; excluded from public manifest; loaded only via dynamic import for `sat-prep` id |
| `docs/sat-gap-lesson-authoring.md` | SAT maintainer docs |
| `docs/sat-copy-audit.md` | SAT maintainer docs |
| `docs/sat-pretest-cursor-template.json` | Diagnostic authoring template |
| `scripts/merge-sat-stretch.mts` | One-off SAT stretch merge tool |
| `e2e/*.spec.ts` (full profile) | Public CI runs `*.public.spec.ts` only — see list in `public-strip-paths.txt` |
| `e2e/helpers/` | Seeds for full-profile e2e only |

## What stays (compile-time)

These remain in the public tree because TypeScript still resolves imports when running `npm run build:public`:

- `src/data/satPretest*.ts` — imported by shared libs (`satDailyStudy`, `satRecommendedLessons`, etc.)
- `src/features/sat/**`, `src/features/campus/**` — lazy-loaded but type-checked; dead paths are tree-shaken in the public bundle

Removing those sources would require a larger refactor (public-only entry graph). The strip list targets **dormant assets** and **full-profile tests**, not every SAT-related source file.

## Validation

After strip, the sync script runs in the worktree:

```bash
npm ci
npm run build:public
```

Sync aborts if the public build fails.

## Related

- Two-build matrix: [CONTRIBUTING.md](../CONTRIBUTING.md)
- Public profile gates: `e2e/public-profile.public.spec.ts`, `e2e/pwa.public.spec.ts`
- Sync dry-run: `node scripts/sync-public-repo.mjs --dry-run`
