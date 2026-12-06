import { afterEach, describe, expect, it, vi } from "vitest";
import { getTasksForUser } from "@/lib/tasks/loader";
import { saveTaskProgress } from "@/lib/tasks/progress";
import { MemoryStorage } from "@/test/memory-storage";
import { buildTaskQuery, fetchTasksForProfile } from "./client";

const hospiceProfile = {
  grief_stage: "anticipating",
  knows_will_status: "yes",
  knows_trust_status: "no",
  knows_property_status: "yes",
  knows_accounts_status: "unknown",
  knows_insurance_status: "yes",
} as const;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("buildTaskQuery", () => {
  it("sends the grief stage and every knowledge answer under the names the API reads", () => {
    expect(buildTaskQuery(hospiceProfile)).toBe(
      "grief_stage=anticipating&knows_will=yes&knows_trust=no&knows_property=yes&knows_accounts=unknown&knows_insurance=yes"
    );
  });

  it("leaves out the stage when onboarding has not set one", () => {
    expect(buildTaskQuery({ ...hospiceProfile, grief_stage: null })).toBe(
      "knows_will=yes&knows_trust=no&knows_property=yes&knows_accounts=unknown&knows_insurance=yes"
    );
  });

  it("returns an empty query when there is no profile yet", () => {
    expect(buildTaskQuery(null)).toBe("");
  });
});

describe("fetchTasksForProfile", () => {
  it("requests tasks for the profile and overlays progress saved in this browser", async () => {
    const apiTasks = getTasksForUser({ griefStage: "anticipating", knowsWill: "yes" });
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ tasks: apiTasks }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);
    const storage = new MemoryStorage();
    saveTaskProgress("find-or-create-poa", { status: "completed" }, storage);

    const tasks = await fetchTasksForProfile(hospiceProfile, storage);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/tasks?grief_stage=anticipating&knows_will=yes&knows_trust=no&knows_property=yes&knows_accounts=unknown&knows_insurance=yes"
    );
    expect(tasks).toHaveLength(apiTasks.length);
    expect(tasks.find((task) => task.id === "find-or-create-poa")?.status).toBe("completed");
    expect(tasks.find((task) => task.id === "understand-care-wishes")?.status).toBe("pending");
  });

  it("throws a readable error when the API answers with a failure status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: "Internal server error" }), { status: 500 })
      )
    );

    await expect(fetchTasksForProfile(hospiceProfile, new MemoryStorage())).rejects.toThrow(
      "Failed to fetch tasks"
    );
  });

  it("rejects when the network request itself fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network error")));

    await expect(fetchTasksForProfile(hospiceProfile, new MemoryStorage())).rejects.toThrow(
      "Network error"
    );
  });
});
