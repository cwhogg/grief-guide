import type { Task, TimelineCategory } from "@/lib/supabase/types";

// The order and wording of the headings in the task list.
const TIMELINE_SECTIONS: { category: TimelineCategory; label: string; description: string }[] = [
  { category: "discovery", label: "Find Out First", description: "Gather information you don't know" },
  { category: "anticipating", label: "While Preparing", description: "Before the loss occurs" },
  { category: "immediate", label: "Immediate", description: "First 24-48 hours" },
  { category: "first_week", label: "First Week", description: "Days 2-7" },
  { category: "first_month", label: "First Month", description: "Weeks 2-4" },
  { category: "ongoing", label: "Ongoing", description: "As needed" },
];

export interface TaskListSection {
  category: TimelineCategory;
  label: string;
  description: string;
  tasks: Task[];
}

export interface TaskListView {
  // Open tasks (not started, in progress, stuck), grouped and in the order to do them.
  sections: TaskListSection[];
  // Done and skipped tasks, most recently finished first.
  completed: Task[];
  // The task to open first: one already in progress, else the first open task.
  nextTaskId: string | null;
  stats: { total: number; done: number; remaining: number };
}

export function isFinished(task: Task): boolean {
  return task.status === "completed" || task.status === "skipped";
}

export function buildTaskListView(tasks: Task[]): TaskListView {
  const open = tasks.filter((task) => !isFinished(task));
  const completed = tasks
    .filter(isFinished)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));

  const sections: TaskListSection[] = [];
  for (const section of TIMELINE_SECTIONS) {
    const sectionTasks = open
      .filter((task) => task.timeline_category === section.category)
      .sort((a, b) => a.priority - b.priority);
    if (sectionTasks.length > 0) {
      sections.push({ ...section, tasks: sectionTasks });
    }
  }

  const ordered = sections.flatMap((section) => section.tasks);
  const next = ordered.find((task) => task.status === "in_progress") ?? ordered[0] ?? null;

  return {
    sections,
    completed,
    nextTaskId: next ? next.id : null,
    stats: { total: tasks.length, done: completed.length, remaining: open.length },
  };
}
