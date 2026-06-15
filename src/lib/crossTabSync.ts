import { notifyDataUpdated } from "@/lib/dataSync";
import { usePreferences } from "@/stores/preferences";
import { useProgress } from "@/stores/progress";

const LEARN_PREFIX = "learnv2_";
const DEBOUNCE_MS = 120;

let wired = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function isLearnStorageKey(key: string | null): boolean {
  return Boolean(key && (key.startsWith(LEARN_PREFIX) || key.startsWith("learnapp_")));
}

async function rehydrateStores(): Promise<void> {
  await Promise.all([
    useProgress.persist.rehydrate(),
    usePreferences.persist.rehydrate(),
  ]);
  notifyDataUpdated();
}

function scheduleRehydrate(): void {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void rehydrateStores();
  }, DEBOUNCE_MS);
}

/** Listen for localStorage writes from other tabs and refresh in-memory stores. */
export function initCrossTabSync(): void {
  if (typeof window === "undefined" || wired) return;
  wired = true;

  window.addEventListener("storage", (event) => {
    if (!isLearnStorageKey(event.key)) return;
    scheduleRehydrate();
  });

  window.addEventListener("focus", () => {
    scheduleRehydrate();
  });
}
