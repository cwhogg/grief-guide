import type { Task, TaskStatus } from "@/lib/supabase/types";
import {
  STORAGE_KEYS,
  getBrowserStorage,
  type KeyValueStorage,
} from "@/lib/storage/local";

// Task progress lives in the browser (demo mode has no accounts), so it
// survives reloads and is never shared between visitors.
export interface TaskProgressEntry {
  status?: TaskStatus;
  notes?: string | null;
  completed_at?: string | null;
  updated_at: string;
}

export type TaskProgressMap = Record<string, TaskProgressEntry>;

export type TaskProgressUpdate = Partial<Pick<Task, "status" | "notes">>;

// Shown by pages that can display an error when a save is refused.
export const SAVE_FAILED_MESSAGE =
  "Couldn't save this change in your browser. It will be lost when you leave this page.";

export interface SaveTaskProgressResult {
  // The full progress map including this update.
  progress: TaskProgressMap;
  // False when the browser refused to store it (storage full or blocked).
  // The update then lasts only until the page is closed, so callers that
  // can show an error should.
  saved: boolean;
}

function isProgressEntry(value: unknown): value is TaskProgressEntry {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function loadTaskProgress(
  storage: KeyValueStorage | null = getBrowserStorage()
): TaskProgressMap {
  if (!storage) return {};
  try {
    const raw = storage.getItem(STORAGE_KEYS.taskProgress);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    // Keep only well-formed entries; ignore anything else that was stored.
    const progress: TaskProgressMap = {};
    for (const [taskId, entry] of Object.entries(parsed)) {
      if (isProgressEntry(entry)) progress[taskId] = entry;
    }
    return progress;
  } catch {
    return {};
  }
}

// Records a status or notes change for one task.
export function saveTaskProgress(
  taskId: string,
  update: TaskProgressUpdate,
  storage: KeyValueStorage | null = getBrowserStorage(),
  now: Date = new Date()
): SaveTaskProgressResult {
  const progress = loadTaskProgress(storage);
  const timestamp = now.toISOString();
  const entry: TaskProgressEntry = { ...progress[taskId], updated_at: timestamp };

  if (update.status !== undefined) {
    entry.status = update.status;
    entry.completed_at = update.status === "completed" ? timestamp : null;
  }
  if (update.notes !== undefined) {
    entry.notes = update.notes;
  }

  const next: TaskProgressMap = { ...progress, [taskId]: entry };
  let saved = false;
  if (storage) {
    try {
      storage.setItem(STORAGE_KEYS.taskProgress, JSON.stringify(next));
      saved = true;
    } catch (error) {
      console.error("Failed to save task progress:", error);
    }
  }
  return { progress: next, saved };
}

// Overlays saved progress onto tasks freshly loaded from the API.
export function applyTaskProgress(tasks: Task[], progress: TaskProgressMap): Task[] {
  return tasks.map((task) => {
    const entry = progress[task.id];
    if (!entry) return task;
    return {
      ...task,
      status: entry.status ?? task.status,
      notes: entry.notes !== undefined ? entry.notes : task.notes,
      completed_at:
        entry.completed_at !== undefined ? entry.completed_at : task.completed_at,
      updated_at: entry.updated_at,
    };
  });
}
