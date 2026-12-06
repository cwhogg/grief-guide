import { describe, expect, it } from "vitest";
import { MemoryStorage } from "@/test/memory-storage";
import { STORAGE_KEYS, clearAllUserData, clearChatData } from "./local";

function seededStorage(): MemoryStorage {
  const storage = new MemoryStorage();
  storage.setItem(
    STORAGE_KEYS.chatState,
    JSON.stringify({ messages: [{ role: "user", content: "My dad Walter is in hospice" }] })
  );
  storage.setItem(STORAGE_KEYS.chatVisited, "true");
  storage.setItem(STORAGE_KEYS.cacheVersion, "15");
  storage.setItem(
    STORAGE_KEYS.taskProgress,
    JSON.stringify({ "order-death-certificates": { status: "completed" } })
  );
  storage.setItem("checklist-death-certificate", JSON.stringify(["bank", "insurance"]));
  storage.setItem(
    "paperwork-progress-notify-social-security",
    JSON.stringify({ currentStep: 2 })
  );
  storage.setItem("grief-guide-user", JSON.stringify({ state: { profile: null } }));
  storage.setItem("theme", "dark");
  return storage;
}

describe("clearChatData", () => {
  it("removes the conversation and first-visit hint but keeps task progress", () => {
    const storage = seededStorage();

    clearChatData(storage);

    expect(storage.getItem(STORAGE_KEYS.chatState)).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.chatVisited)).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.taskProgress)).not.toBeNull();
    expect(storage.getItem("checklist-death-certificate")).not.toBeNull();
  });
});

describe("clearAllUserData", () => {
  it("removes the conversation, task progress, checklists and paperwork drafts", () => {
    const storage = seededStorage();

    clearAllUserData(storage);

    expect(storage.getItem(STORAGE_KEYS.chatState)).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.chatVisited)).toBeNull();
    expect(storage.getItem(STORAGE_KEYS.taskProgress)).toBeNull();
    expect(storage.getItem("checklist-death-certificate")).toBeNull();
    expect(storage.getItem("paperwork-progress-notify-social-security")).toBeNull();
  });

  it("leaves the profile store, cache version and unrelated keys alone", () => {
    const storage = seededStorage();

    clearAllUserData(storage);

    expect(storage.getItem("grief-guide-user")).not.toBeNull();
    expect(storage.getItem(STORAGE_KEYS.cacheVersion)).toBe("15");
    expect(storage.getItem("theme")).toBe("dark");
  });
});
