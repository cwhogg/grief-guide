import { describe, expect, it } from "vitest";
import { getTasksForUser } from "@/lib/tasks/loader";
import type { Task, TaskStatus } from "@/lib/supabase/types";
import { buildTaskListView } from "./list-view";

function withStatus(tasks: Task[], statuses: Record<string, TaskStatus>): Task[] {
  return tasks.map((task) =>
    statuses[task.id]
      ? { ...task, status: statuses[task.id], updated_at: "2026-12-07T15:00:00.000Z" }
      : task
  );
}

// "Recently passed", will status unknown: ten first-days tasks plus one find-out task.
const firstDays = getTasksForUser({
  griefStage: "immediate",
  knowsWill: "unknown",
  knowsTrust: "yes",
  knowsProperty: "yes",
  knowsAccounts: "yes",
  knowsInsurance: "yes",
});

describe("buildTaskListView", () => {
  it("groups open tasks under their timeline heading, in the order they should be done", () => {
    const view = buildTaskListView(firstDays);

    expect(view.sections.map((section) => section.label)).toEqual(["Find Out First", "Immediate"]);
    const immediate = view.sections[1];
    expect(immediate.description).toBe("First 24-48 hours");
    expect(immediate.tasks.map((task) => task.id).slice(0, 3)).toEqual([
      "handle-immediate-arrangements",
      "order-death-certificates",
      "call-someone-to-help",
    ]);
  });

  it("moves done and skipped tasks out of their section into the completed list", () => {
    const tasks = withStatus(firstDays, {
      "order-death-certificates": "completed",
      "secure-home": "skipped",
    });

    const view = buildTaskListView(tasks);

    const openIds = view.sections.flatMap((section) => section.tasks.map((task) => task.id));
    expect(openIds).not.toContain("order-death-certificates");
    expect(openIds).not.toContain("secure-home");
    expect(view.completed.map((task) => task.id).sort()).toEqual([
      "order-death-certificates",
      "secure-home",
    ]);
  });

  it("keeps in-progress and stuck tasks in the open list", () => {
    const tasks = withStatus(firstDays, {
      "notify-employer": "in_progress",
      "find-life-insurance": "blocked",
    });

    const openIds = buildTaskListView(tasks).sections.flatMap((section) =>
      section.tasks.map((task) => task.id)
    );

    expect(openIds).toContain("notify-employer");
    expect(openIds).toContain("find-life-insurance");
  });

  it("leaves out a heading once everything under it is done", () => {
    const tasks = withStatus(firstDays, { "discover-will": "completed" });

    const view = buildTaskListView(tasks);

    expect(view.sections.map((section) => section.label)).toEqual(["Immediate"]);
  });

  it("counts done and skipped together as finished", () => {
    const tasks = withStatus(firstDays, {
      "order-death-certificates": "completed",
      "secure-home": "skipped",
    });

    expect(buildTaskListView(tasks).stats).toEqual({ total: 11, done: 2, remaining: 9 });
  });

  it("suggests the task already in progress as the one to open first", () => {
    const tasks = withStatus(firstDays, { "notify-employer": "in_progress" });

    expect(buildTaskListView(tasks).nextTaskId).toBe("notify-employer");
  });

  it("otherwise suggests the first open task on the list", () => {
    const tasks = withStatus(firstDays, { "discover-will": "completed" });

    expect(buildTaskListView(tasks).nextTaskId).toBe("handle-immediate-arrangements");
  });

  it("has nothing to suggest when every task is finished", () => {
    const everything: Record<string, TaskStatus> = {};
    firstDays.forEach((task) => (everything[task.id] = "completed"));

    const view = buildTaskListView(withStatus(firstDays, everything));

    expect(view.sections).toEqual([]);
    expect(view.nextTaskId).toBeNull();
    expect(view.stats.remaining).toBe(0);
  });
});
