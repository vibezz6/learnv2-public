import { notifyCrossTabDomainRefresh } from "@/lib/crossTabRehydrate";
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
  notifyCrossTabDomainRefresh();
}

function scheduleRehydrate(): void {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void rehydrateStores();
  }, DEBOUNCE_MS);
}

/** Dispatch a synthetic storage event so listeners (this tab or tests) can rehydrate. */
export function broadcastStorageChange(key: string, storage: Storage = localStorage): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new StorageEvent("storage", {
      key,
      newValue: storage.getItem(key),
      storageArea: storage,
    }),
  );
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

/** @internal Reset module state between unit tests. */
export function _resetCrossTabSyncForTests(): void {
  wired = false;
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}
