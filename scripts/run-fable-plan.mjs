#!/usr/bin/env node
/**
 * Run Fable 5 in plan mode via @cursor/sdk; capture thinking + 9-day agent plan.
 * Model: claude-fable-5 with thinking=true, effort=high (not xhigh/max).
 *
 * Usage:
 *   CURSOR_API_KEY=cursor_... npm run fable:plan
 *   npm run fable:plan:dry    # list Fable models on your account
 *
 * Or put CURSOR_API_KEY in .env.local (gitignored).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { Agent, Cursor, CursorAgentError } from "@cursor/sdk";

const ROOT = resolve(import.meta.dirname, "..");
const PROMPT_PATH = resolve(ROOT, "docs/fable-plan-prompt.md");
const PLAN_PATH = resolve(ROOT, "docs/agent-plan-9d.md");
const THINKING_PATH = resolve(ROOT, "docs/fable-9d-thinking.md");
const META_PATH = resolve(ROOT, "docs/fable-9d-meta.json");

const dryRun = process.argv.includes("--dry-run") || process.argv.includes("--list-models");

function loadEnvLocal() {
  const path = resolve(ROOT, ".env.local");
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (key && !process.env[key]) process.env[key] = value;
  }
}

function requireApiKey() {
  loadEnvLocal();
  const apiKey = process.env.CURSOR_API_KEY?.trim();
  if (!apiKey) {
    console.error(
      "Missing CURSOR_API_KEY. Set env var or add to .env.local.\n" +
        "Create one at https://cursor.com/dashboard/integrations",
    );
    process.exit(1);
  }
  return apiKey;
}

function isFableModel(model) {
  return /fable/i.test(model.id) || /fable/i.test(model.displayName ?? "");
}

function paramValue(params, id) {
  return params?.find((p) => p.id === id)?.value;
}

function isExcludedEffort(value) {
  return value === "xhigh" || value === "max" || /extra/i.test(String(value ?? ""));
}

function scoreFableVariant(variant) {
  const params = variant.params ?? [];
  const effort = paramValue(params, "effort");
  const thinking = paramValue(params, "thinking");
  const context = paramValue(params, "context");

  if (!effort || isExcludedEffort(effort)) return -1;
  if (effort !== "high") return 0;
  if (thinking !== "true") return 1;
  if (context === "300k") return 3;
  if (context === "1m") return 2;
  return 1;
}

function buildModelSelection(model) {
  const rankedVariants = (model.variants ?? [])
    .map((variant) => ({ variant, score: scoreFableVariant(variant) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  if (rankedVariants[0]?.variant.params?.length) {
    return { id: model.id, params: rankedVariants[0].variant.params };
  }

  const effort = model.parameters?.find((p) => p.id === "effort");
  const thinking = model.parameters?.find((p) => p.id === "thinking");
  const hasEffort = effort?.values?.some((v) => v.value === "high");
  const hasThinking = thinking?.values?.some((v) => v.value === "true");

  if (hasEffort) {
    const params = [{ id: "effort", value: "high" }];
    if (hasThinking) params.unshift({ id: "thinking", value: "true" });
    return { id: model.id, params };
  }

  const legacyThinking = model.parameters?.find((p) => p.id === "thinking");
  const high = legacyThinking?.values?.find((v) => v.value === "high")?.value;
  return {
    id: model.id,
    params: high ? [{ id: "thinking", value: "high" }] : undefined,
  };
}

function resolveFableModel(models, overrideId) {
  if (overrideId) {
    const model = models.find((m) => m.id === overrideId);
    if (!model) {
      console.error(`FABLE_MODEL_ID not found: ${overrideId}`);
      console.error("Available ids:", models.map((m) => m.id).join(", "));
      process.exit(1);
    }
    return buildModelSelection(model);
  }

  const fable = models.find(isFableModel);
  if (!fable) return null;
  return buildModelSelection(fable);
}

function printModelInfo(model, selection) {
  console.log(`  id: ${model.id}`);
  if (model.displayName) console.log(`  displayName: ${model.displayName}`);
  if (model.description) console.log(`  description: ${model.description}`);
  if (model.parameters?.length) {
    console.log("  parameters:", JSON.stringify(model.parameters, null, 2));
  }
  if (model.variants?.length) {
    console.log(
      "  variants:",
      model.variants.map((v) => v.displayName ?? JSON.stringify(v.params)).join(", "),
    );
  }
  console.log("  resolved selection:", JSON.stringify(selection));
}

async function listModels(apiKey) {
  const models = await Cursor.models.list({ apiKey });
  const fableModels = models.filter(isFableModel);

  console.log(`Found ${models.length} models; ${fableModels.length} Fable-related.\n`);

  if (fableModels.length === 0) {
    console.error("No Fable model on this account. Set FABLE_MODEL_ID to a model id from:");
    for (const m of models) console.error(`  - ${m.id} (${m.displayName ?? "no name"})`);
    process.exit(1);
  }

  for (const model of fableModels) {
    console.log("—".repeat(40));
    printModelInfo(model, buildModelSelection(model));
  }

  const selection = resolveFableModel(models, process.env.FABLE_MODEL_ID?.trim());
  console.log("\nWould use:");
  printModelInfo(
    models.find((m) => m.id === selection.id) ?? { id: selection.id },
    selection,
  );
}

function loadPrompt() {
  if (!existsSync(PROMPT_PATH)) {
    console.error(`Missing prompt file: ${PROMPT_PATH}`);
    process.exit(1);
  }
  const body = readFileSync(PROMPT_PATH, "utf8");
  return `${body.trim()}\n\n---\n\nOutput the complete plan markdown in your assistant response. The runner will save it to docs/agent-plan-9d.md. Do not use the Write tool unless necessary; prefer returning the full document as text.\n`;
}

function writeOutputs({ thinking, assistant, result, model, agentId, runId, requestId }) {
  const createdAt = new Date().toISOString();
  const planBody = (result?.result ?? assistant).trim();

  const thinkingDoc = [
    "# Fable 5 thinking trace",
    "",
    `- createdAt: ${createdAt}`,
    `- model: ${JSON.stringify(model)}`,
    `- agentId: ${agentId}`,
    `- runId: ${runId}`,
    `- requestId: ${requestId ?? "n/a"}`,
    "",
    "---",
    "",
    thinking.trim() || "(no thinking events captured)",
    "",
  ].join("\n");

  writeFileSync(THINKING_PATH, thinkingDoc);
  writeFileSync(PLAN_PATH, planBody ? `${planBody}\n` : "");
  writeFileSync(
    META_PATH,
    `${JSON.stringify(
      {
        createdAt,
        agentId,
        runId,
        requestId: requestId ?? null,
        model,
        status: result?.status ?? "unknown",
        durationMs: result?.durationMs ?? null,
        planPath: "docs/agent-plan-9d.md",
        thinkingPath: "docs/fable-9d-thinking.md",
      },
      null,
      2,
    )}\n`,
  );

  console.error(`\nWrote ${PLAN_PATH}`);
  console.error(`Wrote ${THINKING_PATH}`);
  console.error(`Wrote ${META_PATH}`);
}

async function runPlan(apiKey) {
  const models = await Cursor.models.list({ apiKey });
  const model = resolveFableModel(models, process.env.FABLE_MODEL_ID?.trim());
  if (!model) {
    console.error("No Fable model found. Run: npm run fable:plan:dry");
    process.exit(1);
  }

  console.error(`Using model: ${JSON.stringify(model)}`);
  const prompt = loadPrompt();

  const agent = await Agent.create({
    apiKey,
    model,
    mode: "plan",
    local: {
      cwd: ROOT,
      settingSources: [],
    },
  });

  try {
    const run = await agent.send(prompt);
    console.error(`run.id=${run.id} requestId=${run.requestId ?? "n/a"}`);

    let thinking = "";
    let assistant = "";

    for await (const event of run.stream()) {
      if (event.type === "thinking") {
        thinking += event.text;
        process.stderr.write(event.text);
      }
      if (event.type === "assistant") {
        for (const block of event.message.content) {
          if (block.type === "text") {
            assistant += block.text;
          }
        }
      }
    }

    const result = await run.wait();
    writeOutputs({
      thinking,
      assistant,
      result,
      model,
      agentId: agent.agentId,
      runId: run.id,
      requestId: run.requestId ?? result.requestId,
    });

    if (result.status === "error") {
      console.error(`Run failed: ${result.id}`);
      process.exit(2);
    }

    if (result.status === "cancelled") {
      console.error(`Run cancelled: ${result.id}`);
      process.exit(2);
    }

    console.error(`\nDone (${result.durationMs ?? "?"}ms).`);
  } finally {
    await agent[Symbol.asyncDispose]();
  }
}

async function main() {
  const apiKey = requireApiKey();

  try {
    if (dryRun) {
      await listModels(apiKey);
      return;
    }
    await runPlan(apiKey);
  } catch (err) {
    if (err instanceof CursorAgentError) {
      console.error(`SDK error: ${err.message}`);
      if (err.requestId) console.error(`requestId: ${err.requestId}`);
      console.error(`retryable: ${err.isRetryable}`);
      process.exit(1);
    }
    throw err;
  }
}

main();
