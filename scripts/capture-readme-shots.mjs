#!/usr/bin/env node
/**
 * Capture README screenshots from a running preview server.
 *
 * Usage:
 *   npm run build && npm run preview &
 *   node scripts/capture-readme-shots.mjs
 *
 * Or full profile Today + SAT hub:
 *   npm run build && npm run preview
 *   node scripts/capture-readme-shots.mjs --full
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "docs/images");
const full = process.argv.includes("--full");
const baseURL = process.env.PREVIEW_URL ?? "http://127.0.0.1:8080";

function seedScript(fullProfile) {
  return () => {
    localStorage.setItem(
      "learnv2_preferences",
      JSON.stringify({
        state: {
          onboardingCompleted: true,
          theme: "dark",
          satTestDate: fullProfile ? "2026-08-22" : undefined,
          placementGoal: fullProfile ? "sat" : "foundations",
        },
        version: 0,
      }),
    );
  };
}

async function capture() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.addInitScript(seedScript(full));

  await page.goto(`${baseURL}/`);
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: path.join(outDir, "today-dashboard.png"), fullPage: false });
  console.log("Wrote docs/images/today-dashboard.png");

  if (full) {
    await page.goto(`${baseURL}/subjects/sat-prep`);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: path.join(outDir, "sat-hub.png"), fullPage: false });
    console.log("Wrote docs/images/sat-hub.png");
  } else {
    await page.goto(`${baseURL}/subjects`);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: path.join(outDir, "subjects-foundation.png"), fullPage: false });
    console.log("Wrote docs/images/subjects-foundation.png");
  }

  await browser.close();
}

async function main() {
  try {
    execSync(`curl -sf ${baseURL}/ > /dev/null`, { stdio: "pipe" });
  } catch {
    console.error(`Preview not reachable at ${baseURL}. Start with: npm run build && npm run preview`);
    process.exit(1);
  }
  await capture();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
