"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { TaskList } from "@/components/tasks/TaskList";
import { ViewSwitcher } from "@/components/navigation/ViewSwitcher";
import { useUser } from "@/hooks/useUser";
import type { Task } from "@/lib/supabase/types";
import { fetchTasksForProfile } from "@/lib/tasks/client";
import { SAVE_FAILED_MESSAGE, applyTaskProgress, saveTaskProgress } from "@/lib/tasks/progress";

export default function TasksPage() {
  const router = useRouter();
  const { user, profile, isLoading: userLoading, initialize } = useUser();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (!userLoading && !user) {
      router.push("/login");
    }
    if (!userLoading && profile && !profile.onboarding_completed) {
      router.push("/onboarding");
    }
  }, [userLoading, user, profile, router]);

  const fetchTasks = useCallback(async () => {
    try {
      setTasks(await fetchTasksForProfile(profile));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setIsLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    if (user && profile?.onboarding_completed) {
      fetchTasks();
    }
  }, [user, profile, fetchTasks]);

  const handleTaskUpdate = async (
    taskId: string,
    updates: Partial<Task>
  ): Promise<void> => {
    // Progress is saved in this browser (see src/lib/tasks/progress.ts)
    const { progress, saved } = saveTaskProgress(taskId, {
      status: updates.status,
      notes: updates.notes,
    });
    setTasks((prev) => applyTaskProgress(prev, progress));
    setSaveError(saved ? null : SAVE_FAILED_MESSAGE);
  };

  if (userLoading) {
    return (
      <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-[var(--background)]">
        <div className="text-[var(--foreground-muted)]">Loading...</div>
      </div>
    );
  }

  if (!user || !profile?.onboarding_completed) {
    return null;
  }

  return (
    <main className="min-h-screen min-h-[100dvh] bg-[var(--background)]">
      {/* Header: same shape as the chat header, so switching views keeps your place */}
      <header className="bg-white border-b border-[var(--gray-200)] px-5 py-3 safe-area-top">
        <div className="flex items-center justify-between gap-3 max-w-3xl mx-auto">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 bg-[var(--primary-100)]">
              <svg className="w-5 h-5 text-[var(--primary-500)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5} aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-[var(--foreground)] truncate">Grief Guide</p>
              <p className="text-xs text-[var(--foreground-muted)] truncate">One step at a time</p>
            </div>
          </div>
          <ViewSwitcher current="tasks" />
        </div>
      </header>

      {/* Main content */}
      <div className="max-w-3xl mx-auto px-5 py-8">
        {error && (
          <div className="mb-6 p-4 bg-[var(--error)]/10 border border-[var(--error)]/30 rounded-[var(--radius-lg)] text-[var(--error)]">
            {error}
            <button
              onClick={() => {
                setError(null);
                fetchTasks();
              }}
              className="ml-4 underline hover:no-underline"
            >
              Try again
            </button>
          </div>
        )}

        {saveError && (
          <div className="mb-6 p-4 bg-[var(--error)]/10 border border-[var(--error)]/30 rounded-[var(--radius-lg)] text-[var(--error)]">
            {saveError}
          </div>
        )}

        <TaskList
          tasks={tasks}
          onTaskUpdate={handleTaskUpdate}
          isLoading={isLoading}
        />

        <p className="mt-12 text-center">
          <a
            href="tel:988"
            className="text-xs text-[var(--foreground-muted)] hover:text-[var(--purple-main)] transition-colors"
          >
            In crisis? Call or text 988
          </a>
        </p>
      </div>
    </main>
  );
}
