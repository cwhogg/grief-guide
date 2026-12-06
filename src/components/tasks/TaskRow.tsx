"use client";

import { useState } from "react";
import Link from "next/link";
import type { Task, TaskStatus } from "@/lib/supabase/types";
import { isFinished } from "@/lib/tasks/list-view";

interface TaskRowProps {
  task: Task;
  expanded: boolean;
  onToggle: () => void;
  onStatusChange: (taskId: string, status: TaskStatus) => void;
  onNotesChange: (taskId: string, notes: string) => void;
}

// Same wording as the status labels on the chat's task cards.
const STATUS_LABEL: Partial<Record<TaskStatus, { label: string; className: string }>> = {
  in_progress: { label: "In progress", className: "bg-blue-100 text-blue-700" },
  blocked: { label: "Stuck", className: "bg-[var(--accent-400)]/20 text-[var(--accent-600)]" },
  skipped: { label: "Skipped", className: "bg-[var(--gray-100)] text-[var(--gray-500)]" },
};

const QUIET_BUTTON =
  "px-3 py-2.5 text-sm text-[var(--gray-600)] rounded-[var(--radius-md)] hover:bg-[var(--gray-100)] hover:text-[var(--gray-900)]";

const DETAIL_HEADING = "text-sm font-medium text-[var(--gray-900)]";
const DETAIL_LIST =
  "mt-1 space-y-1 pl-5 list-disc text-sm leading-relaxed text-[var(--gray-600)] marker:text-[var(--gray-400)]";

export function TaskRow({ task, expanded, onToggle, onStatusChange, onNotesChange }: TaskRowProps) {
  const [notes, setNotes] = useState(task.notes || "");
  const finished = isFinished(task);
  const status = STATUS_LABEL[task.status];
  const panelId = `task-panel-${task.id}`;
  const notesId = `task-notes-${task.id}`;
  const notesChanged = notes !== (task.notes || "");

  return (
    <li>
      <div className="flex items-start gap-3 px-4 py-3.5">
        <button
          type="button"
          onClick={() => onStatusChange(task.id, finished ? "pending" : "completed")}
          aria-label={finished ? `Reopen "${task.title}"` : `Mark "${task.title}" as done`}
          className="group flex-shrink-0 -m-2 p-2 rounded-full"
        >
          <span
            className={`flex items-center justify-center w-[22px] h-[22px] rounded-full border-[1.5px] ${
              task.status === "completed"
                ? "bg-[var(--primary-500)] border-[var(--primary-500)]"
                : task.status === "skipped"
                ? "bg-[var(--gray-300)] border-[var(--gray-300)]"
                : "border-[var(--gray-400)] group-hover:border-[var(--primary-500)] group-hover:bg-[var(--primary-50)]"
            }`}
          >
            {finished && (
              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-controls={panelId}
          className="flex-1 min-w-0 flex items-start gap-3 text-left rounded-[var(--radius-sm)]"
        >
          <span className="flex-1 min-w-0">
            <span
              className={`block font-medium leading-snug ${
                finished ? "text-[var(--gray-500)] line-through" : "text-[var(--gray-900)]"
              }`}
            >
              {task.title}
            </span>
            {!expanded && !finished && task.description && (
              <span className="mt-0.5 text-sm text-[var(--gray-500)] line-clamp-2">
                {task.description}
              </span>
            )}
            <span className="flex items-center gap-2 mt-1.5 text-xs text-[var(--gray-500)]">
              {status && (
                <span className={`px-2 py-0.5 rounded-full font-medium ${status.className}`}>
                  {status.label}
                </span>
              )}
              <span className="capitalize">{task.task_type.replace(/_/g, " ")}</span>
            </span>
          </span>
          <svg
            className={`flex-shrink-0 w-5 h-5 mt-0.5 text-[var(--gray-400)] transition-transform ${expanded ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div id={panelId} className="px-4 pb-5 sm:pl-[50px] space-y-4">
          {task.description && (
            <p className="text-sm leading-relaxed text-[var(--gray-600)]">{task.description}</p>
          )}

          {task.why_it_matters && (
            <div className="pl-3 border-l-2 border-[var(--primary-300)]">
              <h4 className={DETAIL_HEADING}>Why this matters</h4>
              <p className="mt-0.5 text-sm leading-relaxed text-[var(--gray-600)]">{task.why_it_matters}</p>
            </div>
          )}

          {task.documents_needed && task.documents_needed.length > 0 && (
            <div>
              <h4 className={DETAIL_HEADING}>What you&apos;ll need</h4>
              <ul className={DETAIL_LIST}>
                {task.documents_needed.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {task.tips && task.tips.length > 0 && (
            <div>
              <h4 className={DETAIL_HEADING}>Tips</h4>
              <ul className={DETAIL_LIST}>
                {task.tips.map((tip, index) => (
                  <li key={index}>{tip}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label htmlFor={notesId} className={DETAIL_HEADING}>
              Your notes
            </label>
            <textarea
              id={notesId}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="A name, a phone number, a reference number"
              className="input text-sm mt-1"
              rows={2}
            />
            {notesChanged && (
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => onNotesChange(task.id, notes)}
                  className="px-3 py-2 text-sm font-medium text-white bg-[var(--primary-600)] rounded-[var(--radius-md)] hover:bg-[var(--primary-700)]"
                >
                  Save note
                </button>
                <button type="button" onClick={() => setNotes(task.notes || "")} className={QUIET_BUTTON}>
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!finished && (
              <Link
                href={`/chat?task=${encodeURIComponent(task.id)}`}
                className="px-4 py-2.5 text-sm font-medium text-[var(--accent-600)] bg-[var(--accent-400)]/10 border border-[var(--accent-400)]/30 rounded-[var(--radius-md)] hover:bg-[var(--accent-400)]/20"
              >
                Walk me through it
              </Link>
            )}
            {task.is_paperwork_task && task.paperwork_wizard_id && (
              <Link href={`/tasks/${task.id}`} className={QUIET_BUTTON}>
                Open the paperwork guide
              </Link>
            )}
            {finished ? (
              <button type="button" onClick={() => onStatusChange(task.id, "pending")} className={QUIET_BUTTON}>
                Reopen
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onStatusChange(task.id, task.status === "in_progress" ? "pending" : "in_progress")}
                  className={QUIET_BUTTON}
                >
                  {task.status === "in_progress" ? "Not started yet" : "I’ve started this"}
                </button>
                <button
                  type="button"
                  onClick={() => onStatusChange(task.id, task.status === "blocked" ? "pending" : "blocked")}
                  className={QUIET_BUTTON}
                >
                  {task.status === "blocked" ? "No longer stuck" : "I’m stuck"}
                </button>
                <button type="button" onClick={() => onStatusChange(task.id, "skipped")} className={QUIET_BUTTON}>
                  Skip
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
