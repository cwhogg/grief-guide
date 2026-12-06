"use client";

import { useMemo, useState } from "react";
import { TaskRow } from "./TaskRow";
import type { Task, TaskStatus } from "@/lib/supabase/types";
import { buildTaskListView } from "@/lib/tasks/list-view";

interface TaskListProps {
  tasks: Task[];
  onTaskUpdate: (taskId: string, updates: Partial<Task>) => Promise<void>;
  isLoading?: boolean;
}

function getProgressMessage(done: number, remaining: number): string {
  if (remaining === 0) {
    return "Everything on your list is done.";
  } else if (done === 0) {
    return "There's no rush. Start with whatever feels manageable.";
  } else if (done === 1) {
    return "You've gotten one thing done. That counts.";
  } else if (done < 5) {
    return "You're making progress.";
  } else if (done < 10) {
    return "You've handled quite a bit already.";
  } else {
    return "You've accomplished a lot.";
  }
}

const LIST_SURFACE =
  "bg-white border border-[var(--gray-200)] rounded-[var(--radius-lg)] divide-y divide-[var(--gray-100)]";

export function TaskList({ tasks, onTaskUpdate, isLoading }: TaskListProps) {
  const view = useMemo(() => buildTaskListView(tasks), [tasks]);

  // Which task is open. `undefined` means the reader has not chosen, so the
  // list opens the next task to do; `null` means they closed everything.
  const [chosenTaskId, setChosenTaskId] = useState<string | null | undefined>(undefined);
  const [showCompleted, setShowCompleted] = useState(false);
  const openTaskId = chosenTaskId === undefined ? view.nextTaskId : chosenTaskId;

  const handleStatusChange = (taskId: string, status: TaskStatus) => {
    // Finishing the open task hands the "open" slot back to the next one.
    if ((status === "completed" || status === "skipped") && taskId === openTaskId) {
      setChosenTaskId(undefined);
    }
    void onTaskUpdate(taskId, { status });
  };

  const handleNotesChange = (taskId: string, notes: string) => {
    void onTaskUpdate(taskId, { notes });
  };

  const renderRow = (task: Task) => (
    <TaskRow
      key={task.id}
      task={task}
      expanded={task.id === openTaskId}
      onToggle={() => setChosenTaskId(task.id === openTaskId ? null : task.id)}
      onStatusChange={handleStatusChange}
      onNotesChange={handleNotesChange}
    />
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-[var(--foreground-muted)]">Loading your tasks...</div>
      </div>
    );
  }

  const { total, done, remaining } = view.stats;

  return (
    <div className="space-y-8">
      {/* Summary */}
      <div>
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-2xl font-semibold text-[var(--gray-900)]">Your tasks</h1>
          <p className="text-sm text-[var(--gray-600)] tabular-nums">
            {done} of {total} done
          </p>
        </div>
        <div
          className="progress-bar mt-3"
          role="progressbar"
          aria-label="Tasks done"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
        >
          <div className="progress-bar-fill" style={{ width: total > 0 ? `${(done / total) * 100}%` : "0%" }} />
        </div>
        <p className="mt-3 text-sm text-[var(--gray-600)]">{getProgressMessage(done, remaining)}</p>
      </div>

      {/* Open tasks, grouped by when they need doing */}
      {view.sections.map((section) => (
        <section key={section.category} aria-labelledby={`section-${section.category}`}>
          <div className="flex items-baseline justify-between gap-4 px-1 mb-2">
            <h2 id={`section-${section.category}`} className="font-semibold text-[var(--gray-900)]">
              {section.label}
            </h2>
            <p className="text-sm text-[var(--gray-500)] text-right">{section.description}</p>
          </div>
          <ul className={LIST_SURFACE}>{section.tasks.map(renderRow)}</ul>
        </section>
      ))}

      {remaining === 0 && total > 0 && (
        <p className="px-1 text-sm text-[var(--gray-600)]">
          Nothing left to do right now. You can reopen anything under Completed.
        </p>
      )}

      {/* Done and skipped */}
      {view.completed.length > 0 && (
        <section>
          <button
            type="button"
            onClick={() => setShowCompleted(!showCompleted)}
            aria-expanded={showCompleted}
            className="flex items-center gap-1.5 px-1 py-2 font-semibold text-[var(--gray-700)] rounded-[var(--radius-sm)] hover:text-[var(--gray-900)]"
          >
            <svg
              className={`w-4 h-4 text-[var(--gray-400)] transition-transform ${showCompleted ? "rotate-90" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            Completed ({view.completed.length})
          </button>
          {showCompleted && <ul className={`${LIST_SURFACE} mt-1`}>{view.completed.map(renderRow)}</ul>}
        </section>
      )}
    </div>
  );
}
