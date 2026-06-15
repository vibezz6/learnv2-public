#!/usr/bin/env node
/**
 * Sync the current tree to learnv2-public (unrelated history — branches from public/main).
 *
 * Usage:
 *   node scripts/sync-public-repo.mjs           # rsync + strip + build:public + commit + push
 *   node scripts/sync-public-repo.mjs --dry-run # print plan only
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");
const version = execSync("node -p \"require('./package.json').version\"", {
  cwd: root,
  encoding: "utf8",
}).trim();
const branch = `sync/public-v${version}`;
const worktree = path.join(os.tmpdir(), "learnv2-public-sync");
const stripListPath = path.join(root, "scripts/public-strip-paths.txt");

function run(cmd, opts = {}) {
  const { cwd = root, inherit = false } = opts;
  if (dryRun) {
    console.log(`[dry-run] (${cwd}) ${cmd}`);
    return "";
  }
  const out = execSync(cmd, { cwd, encoding: "utf8", stdio: inherit ? "inherit" : "pipe" });
  return typeof out === "string" ? out.trim() : "";
}

function loadStripPaths() {
  if (!fs.existsSync(stripListPath)) return [];
  return fs
    .readFileSync(stripListPath, "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
}

function stripPublicAssets(targetRoot) {
  const paths = loadStripPaths();
  let removed = 0;
  for (const rel of paths) {
    const abs = path.join(targetRoot, rel);
    if (!fs.existsSync(abs)) continue;
    fs.rmSync(abs, { recursive: true, force: true });
    removed += 1;
  }
  return { paths, removed };
}

function printPrTemplate({ version: v, head, stripPaths, stripRemoved }) {
  const title = `sync: v${v} from learnv2 (${head})`;
  const body = `## Summary
- Sync private learnv2 \`${head}\` → learnv2-public
- Public profile build (\`VITE_APP_PROFILE=public\`)
- Stripped ${stripRemoved} dormant path(s) from public tree (see \`scripts/public-strip-paths.txt\`)

## Strip summary
${stripPaths.map((p) => `- \`${p}\``).join("\n")}

## Verify checklist
- [ ] \`npm run build:public\` passed in sync worktree before push
- [ ] \`npm run test:e2e:public\` on learnv2-public branch
- [ ] Vercel preview uses \`VITE_APP_PROFILE=public\`
- [ ] Manifest has no SAT copy
- [ ] Merge PR → main on learnv2-public

## Open PR
\`\`\`bash
gh pr create --repo vibezz6/learnv2-public --head ${branch} --base main --title "${title}" --body-file -
\`\`\`
`;
  console.log("\n--- Suggested PR ---");
  console.log(`Title: ${title}`);
  console.log(body);
}

try {
  run("git remote get-url public");
} catch {
  console.error(
    "Missing git remote `public`. Add it with:\n" +
      "  git remote add public https://github.com/vibezz6/learnv2-public.git",
  );
  process.exit(1);
}

const head = dryRun
  ? execSync("git rev-parse --short HEAD", { cwd: root, encoding: "utf8" }).trim()
  : run("git rev-parse --short HEAD");
const stripPaths = loadStripPaths();
console.log(`Sync learnv2-public from ${head} → branch ${branch}`);
console.log(`Strip list: ${stripPaths.length} path(s) from scripts/public-strip-paths.txt`);

const excludes = [
  ".git",
  "node_modules",
  ".cursor",
  ".env.local",
  "dist",
  "test-results",
  "playwright-report",
].map((e) => `--exclude ${e}`);

const rsyncCmd = `rsync -a --delete ${excludes.join(" ")} ${root}/ ${worktree}/`;

if (dryRun) {
  console.log("\nWould run:");
  console.log("  git fetch public");
  console.log(`  rm -rf ${worktree}`);
  console.log(`  git worktree add ${worktree} public/main -b ${branch}`);
  console.log(`  ${rsyncCmd}`);
  console.log("  strip listed paths from worktree (scripts/public-strip-paths.txt)");
  const existingStrip = stripPaths.filter((rel) => fs.existsSync(path.join(root, rel)));
  for (const rel of existingStrip) {
    console.log(`    rm -rf ${worktree}/${rel}`);
  }
  console.log(`  (${worktree}) npm ci`);
  console.log(`  (${worktree}) npm run build:public   # fail sync if this errors`);
  console.log(`  (${worktree}) npm run test:e2e:public   # fail sync if this errors`);
  console.log(`  git add -A && git commit && git push public HEAD:${branch}`);
  printPrTemplate({ version, head, stripPaths, stripRemoved: existingStrip.length });
  process.exit(0);
}

run("git fetch public");
if (fs.existsSync(worktree)) {
  run(`git worktree remove --force ${worktree}`);
}
run(`git branch -D ${branch} 2>/dev/null || true`);
const remoteBranch = run(`git ls-remote --heads public ${branch} | wc -l`);
const base = remoteBranch !== "0" ? `public/${branch}` : "public/main";
run(`git worktree add ${worktree} ${base} -b ${branch}`);
run(rsyncCmd);

const { removed } = stripPublicAssets(worktree);
console.log(`Stripped ${removed} path(s) from public worktree`);

console.log("Validating public build in worktree…");
run("npm ci", { cwd: worktree, inherit: true });
run("npm run build:public", { cwd: worktree, inherit: true });

console.log("Validating public e2e in worktree…");
run("npx playwright install --with-deps chromium", { cwd: worktree, inherit: true });
run("npm run test:e2e:public", { cwd: worktree, inherit: true });

run("git add -A", { cwd: worktree });
const status = run("git status --porcelain", { cwd: worktree });
if (!status) {
  console.log("No changes — learnv2-public is already up to date.");
  run(`git worktree remove --force ${worktree}`);
  process.exit(0);
}
run(
  `git commit -m "sync: v${version} from learnv2 (${head})"`,
  { cwd: worktree },
);
run(`git push public HEAD:${branch} --force-with-lease`, { cwd: worktree, inherit: true });
run(`git worktree remove --force ${worktree}`);
printPrTemplate({ version, head, stripPaths, stripRemoved: removed });
