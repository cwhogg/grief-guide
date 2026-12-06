import { afterEach, describe, expect, it, vi } from "vitest";
import { getTasksForUser } from "@/lib/tasks/loader";
import { STORAGE_KEYS } from "@/lib/storage/local";
import { MemoryStorage } from "@/test/memory-storage";
import { applyTaskProgress, loadTaskProgress, saveTaskProgress } from "./progress";

const MONDAY = new Date("2026-12-07T15:00:00.000Z");
const TUESDAY = new Date("2026-12-08T09:30:00.000Z");

afterEach(() => {
  vi.restoreAllMocks();
});

describe("saveTaskProgress / loadTaskProgress", () => {
  it("remembers a completed task across a reload", () => {
    const storage = new MemoryStorage();

    const result = saveTaskProgress(
      "order-death-certificates",
      { status: "completed" },
      storage,
      MONDAY
    );

    expect(result.saved).toBe(true);

    // A new page load reads from the same storage.
    expect(loadTaskProgress(storage)).toEqual({
      "order-death-certificates": {
        status: "completed",
        completed_at: "2026-12-07T15:00:00.000Z",
        updated_at: "2026-12-07T15:00:00.000Z",
      },
    });
  });

  it("clears the completion time when a task is reopened", () => {
    const storage = new MemoryStorage();
    saveTaskProgress("order-death-certificates", { status: "completed" }, storage, MONDAY);

    const { progress } = saveTaskProgress(
      "order-death-certificates",
      { status: "in_progress" },
      storage,
      TUESDAY
    );

    expect(progress["order-death-certificates"]).toEqual({
      status: "in_progress",
      completed_at: null,
      updated_at: "2026-12-08T09:30:00.000Z",
    });
  });

  it("keeps the status when only notes change, and other tasks untouched", () => {
    const storage = new MemoryStorage();
    saveTaskProgress("secure-home", { status: "skipped" }, storage, MONDAY);
    saveTaskProgress("notify-employer", { status: "in_progress" }, storage, MONDAY);

    const { progress } = saveTaskProgress(
      "notify-employer",
      { notes: "HR contact is Dana, call back Thursday" },
      storage,
      TUESDAY
    );

    expect(progress["notify-employer"].status).toBe("in_progress");
    expect(progress["notify-employer"].notes).toBe("HR contact is Dana, call back Thursday");
    expect(progress["secure-home"].status).toBe("skipped");
  });

  it("starts fresh when the stored value is corrupt", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEYS.taskProgress, "{not json");

    expect(loadTaskProgress(storage)).toEqual({});
  });

  it("starts fresh when the stored value is not an object", () => {
    const storage = new MemoryStorage();
    storage.setItem(STORAGE_KEYS.taskProgress, JSON.stringify(["completed"]));

    expect(loadTaskProgress(storage)).toEqual({});
  });

  it("ignores stored entries that are not progress records", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      STORAGE_KEYS.taskProgress,
      JSON.stringify({
        "secure-home": { status: "skipped", updated_at: "2026-12-07T15:00:00.000Z" },
        "notify-employer": "completed",
        "open-probate": null,
      })
    );

    expect(Object.keys(loadTaskProgress(storage))).toEqual(["secure-home"]);
  });

  it("reports the update as not saved when the browser refuses to store it", () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const storage = new MemoryStorage();
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };

    const result = saveTaskProgress("secure-home", { status: "completed" }, storage, MONDAY);

    expect(result.saved).toBe(false);
    expect(result.progress["secure-home"].status).toBe("completed");
    expect(loadTaskProgress(storage)).toEqual({});
    expect(errorLog).toHaveBeenCalledTimes(1);
  });
});

describe("applyTaskProgress", () => {
  it("overlays saved status onto tasks from the API and leaves the rest pending", () => {
    const tasks = getTasksForUser({ griefStage: "immediate" });
    const storage = new MemoryStorage();
    saveTaskProgress("order-death-certificates", { status: "completed" }, storage, MONDAY);
    saveTaskProgress("secure-home", { notes: "Neighbor has a key" }, storage, TUESDAY);

    const merged = applyTaskProgress(tasks, loadTaskProgress(storage));
    const byId = new Map(merged.map((task) => [task.id, task]));

    expect(byId.get("order-death-certificates")?.status).toBe("completed");
    expect(byId.get("order-death-certificates")?.completed_at).toBe("2026-12-07T15:00:00.000Z");
    expect(byId.get("secure-home")?.status).toBe("pending");
    expect(byId.get("secure-home")?.notes).toBe("Neighbor has a key");
    expect(byId.get("handle-immediate-arrangements")?.status).toBe("pending");
    expect(merged).toHaveLength(tasks.length);
  });
});
