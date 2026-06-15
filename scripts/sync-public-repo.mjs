#!/usr/bin/env node
/**
 * Sync the current tree to learnv2-public (unrelated history — branches from public/main).
 *
 * Usage:
 *   node scripts/sync-public-repo.mjs           # rsync + commit + push sync branch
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

function run(cmd, opts = {}) {
  const { cwd = root, inherit = false } = opts;
  if (dryRun) {
    console.log(`[dry-run] (${cwd}) ${cmd}`);
    return "";
  }
  const out = execSync(cmd, { cwd, encoding: "utf8", stdio: inherit ? "inherit" : "pipe" });
  return typeof out === "string" ? out.trim() : "";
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

const head = run("git rev-parse --short HEAD");
console.log(`Sync learnv2-public from ${head} → branch ${branch}`);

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
  console.log("Would run:");
  console.log("  git fetch public");
  console.log(`  rm -rf ${worktree}`);
  console.log(`  git worktree add ${worktree} public/main -b ${branch}`);
  console.log(`  ${rsyncCmd}`);
  console.log(`  git add -A && git commit && git push public HEAD:${branch}`);
  console.log(`Then open PR: ${branch} → main on vibezz6/learnv2-public`);
  process.exit(0);
}

run("git fetch public");
if (fs.existsSync(worktree)) {
  run(`git worktree remove --force ${worktree}`);
}
run(`git branch -D ${branch} 2>/dev/null || true`);
run(`git worktree add ${worktree} public/main -b ${branch}`);
run(rsyncCmd);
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
run(`git push public HEAD:${branch}`, { cwd: worktree, inherit: true });
run(`git worktree remove --force ${worktree}`);
console.log(`\nOpen PR on learnv2-public: ${branch} → main`);
console.log("  gh pr create --repo vibezz6/learnv2-public --head " + branch + " --base main");
