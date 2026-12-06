import type { Profile, Task } from "@/lib/supabase/types";
import { getBrowserStorage, type KeyValueStorage } from "@/lib/storage/local";
import { applyTaskProgress, loadTaskProgress } from "@/lib/tasks/progress";

type TaskQueryProfile = Pick<
  Profile,
  | "grief_stage"
  | "knows_will_status"
  | "knows_trust_status"
  | "knows_property_status"
  | "knows_accounts_status"
  | "knows_insurance_status"
>;

// Query string for GET /api/tasks. The parameter names must match the
// ones read in src/app/api/tasks/route.ts.
export function buildTaskQuery(profile: TaskQueryProfile | null | undefined): string {
  const params = new URLSearchParams();
  if (!profile) return params.toString();

  if (profile.grief_stage) params.append("grief_stage", profile.grief_stage);
  if (profile.knows_will_status) params.append("knows_will", profile.knows_will_status);
  if (profile.knows_trust_status) params.append("knows_trust", profile.knows_trust_status);
  if (profile.knows_property_status) params.append("knows_property", profile.knows_property_status);
  if (profile.knows_accounts_status) params.append("knows_accounts", profile.knows_accounts_status);
  if (profile.knows_insurance_status) params.append("knows_insurance", profile.knows_insurance_status);
  return params.toString();
}

// Loads the task list for this profile and overlays the progress saved in
// this browser. Every page that shows tasks must use this, so they agree.
export async function fetchTasksForProfile(
  profile: TaskQueryProfile | null | undefined,
  storage: KeyValueStorage | null = getBrowserStorage()
): Promise<Task[]> {
  const response = await fetch(`/api/tasks?${buildTaskQuery(profile)}`);
  if (!response.ok) {
    throw new Error("Failed to fetch tasks");
  }
  const data = (await response.json()) as { tasks?: Task[] };
  return applyTaskProgress(data.tasks ?? [], loadTaskProgress(storage));
}
