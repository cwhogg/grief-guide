import { describe, expect, it } from "vitest";
import type { Task } from "@/lib/supabase/types";
import { GET } from "./route";

async function taskIds(query: string): Promise<string[]> {
  const response = await GET(new Request(`http://localhost/api/tasks${query}`));
  expect(response.status).toBe(200);
  const body = (await response.json()) as { tasks: Task[] };
  return body.tasks.map((task) => task.id);
}

describe("GET /api/tasks", () => {
  it("returns preparation tasks, not after-death tasks, while the parent is alive", async () => {
    const ids = await taskIds("?grief_stage=anticipating");

    expect(ids).toContain("find-or-create-poa");
    expect(ids).toContain("funeral-wishes-conversation");
    expect(ids).not.toContain("handle-immediate-arrangements");
    expect(ids).not.toContain("order-death-certificates");
  });

  it("returns the first-days tasks when the parent recently passed", async () => {
    const ids = await taskIds("?grief_stage=immediate");

    expect(ids).toContain("handle-immediate-arrangements");
    expect(ids).toContain("order-death-certificates");
    expect(ids).not.toContain("find-or-create-poa");
    expect(ids).not.toContain("open-probate");
  });

  it("returns the estate tasks when the parent passed a while ago", async () => {
    const ids = await taskIds("?grief_stage=navigating");

    expect(ids).toContain("open-probate");
    expect(ids).toContain("file-final-tax-return");
    expect(ids).not.toContain("handle-immediate-arrangements");
  });

  it("adds a find-out task only for the things the user said they do not know", async () => {
    const ids = await taskIds(
      "?grief_stage=immediate&knows_will=unknown&knows_trust=no&knows_property=yes&knows_accounts=yes&knows_insurance=yes"
    );

    expect(ids).toContain("discover-will");
    expect(ids).not.toContain("discover-trust");
    expect(ids).not.toContain("discover-property");
    expect(ids).not.toContain("discover-accounts");
    expect(ids).not.toContain("discover-insurance");
  });

  it("falls back to the first-days list when the stage is missing or not recognised", async () => {
    const missing = await taskIds("");
    const bogus = await taskIds("?grief_stage=bogus");

    expect(missing).toContain("handle-immediate-arrangements");
    expect(bogus).toEqual(missing);
  });

  it("returns every task as not started, because progress is stored in the browser", async () => {
    const response = await GET(new Request("http://localhost/api/tasks?grief_stage=immediate"));
    const body = (await response.json()) as { tasks: Task[] };

    expect(body.tasks.length).toBeGreaterThan(0);
    expect(body.tasks.every((task) => task.status === "pending")).toBe(true);
  });
});
