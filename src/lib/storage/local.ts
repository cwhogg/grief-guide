// Every browser-storage key the app writes, in one place, so "Log out"
// can clear them all.
export const STORAGE_KEYS = {
  chatState: "grief-guide-chat-state",
  chatVisited: "grief-guide-chat-visited",
  cacheVersion: "grief-guide-cache-version",
  taskProgress: "grief-guide-task-progress",
} as const;

// Keys written per task or per checklist (see PaperworkWizard.tsx and
// TaskFlowComponents.tsx).
const USER_DATA_PREFIXES = ["checklist-", "paperwork-progress-"];

export type KeyValueStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem" | "key" | "length"
>;

export function getBrowserStorage(): KeyValueStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    // Storage can be blocked (private mode, disabled cookies).
    return null;
  }
}

// Removes the saved conversation and the first-visit hint.
export function clearChatData(
  storage: KeyValueStorage | null = getBrowserStorage()
): void {
  if (!storage) return;
  storage.removeItem(STORAGE_KEYS.chatState);
  storage.removeItem(STORAGE_KEYS.chatVisited);
}

// Removes everything the user created: conversation, task progress,
// checklist ticks and paperwork drafts. The profile itself is reset by
// useUser.signOut().
export function clearAllUserData(
  storage: KeyValueStorage | null = getBrowserStorage()
): void {
  if (!storage) return;
  clearChatData(storage);
  storage.removeItem(STORAGE_KEYS.taskProgress);

  const doomed: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && USER_DATA_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      doomed.push(key);
    }
  }
  doomed.forEach((key) => storage.removeItem(key));
}
