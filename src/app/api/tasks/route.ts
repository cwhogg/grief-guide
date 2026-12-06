import { NextResponse } from "next/server";
import { parseGriefStage, parseKnowledgeStatus } from "@/lib/profile/request-profile";
import { getTasksForUser } from "@/lib/tasks/loader";

// GET - The task list for a user's situation.
//
// Tasks are generated from the templates in docs/knowledge/tasks and are the
// same for everyone in the same situation. Each visitor's progress (done,
// skipped, notes) is kept in their own browser: see src/lib/tasks/progress.ts.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const tasks = getTasksForUser({
      griefStage: parseGriefStage(searchParams.get("grief_stage")) ?? "immediate",
      knowsWill: parseKnowledgeStatus(searchParams.get("knows_will")),
      knowsTrust: parseKnowledgeStatus(searchParams.get("knows_trust")),
      knowsProperty: parseKnowledgeStatus(searchParams.get("knows_property")),
      knowsAccounts: parseKnowledgeStatus(searchParams.get("knows_accounts")),
      knowsInsurance: parseKnowledgeStatus(searchParams.get("knows_insurance")),
    });

    return NextResponse.json({ tasks });
  } catch (error) {
    console.error("Tasks GET error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
