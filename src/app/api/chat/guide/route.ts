import { openai } from "@/lib/openai/client";
import {
  buildGuideSystemPrompt,
  formatMessagesForAPI,
  type GuideAgentContext,
} from "@/lib/agents/guide";
import { getTasksForUser } from "@/lib/tasks/loader";
import { profileFromRequest } from "@/lib/profile/request-profile";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    // Parse request body
    const body = await request.json();
    const { message, history = [] } = body;

    if (!message?.trim()) {
      return new Response(JSON.stringify({ error: "Message is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    // The browser sends the onboarding profile with every message. Anything
    // missing or invalid falls back to a profile that assumes nothing.
    const profile = profileFromRequest(body.profile);

    // Get tasks for this user
    const tasks = getTasksForUser({
      griefStage: profile.grief_stage || "immediate",
      userRole: profile.user_role || "executor",
      state: profile.state,
      knowsWill: profile.knows_will_status,
      knowsTrust: profile.knows_trust_status,
      knowsProperty: profile.knows_property_status,
      knowsAccounts: profile.knows_accounts_status,
      knowsInsurance: profile.knows_insurance_status,
    });

    // Build context for the agent
    const context: GuideAgentContext = {
      profile,
      tasks,
      conversationHistory: history,
    };

    // Build system prompt
    const systemPrompt = buildGuideSystemPrompt(context);

    // Format messages for OpenAI
    const messages = formatMessagesForAPI(systemPrompt, history, message);

    // Create streaming response
    const stream = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      stream: true,
      temperature: 0.7,
      max_tokens: 1000,
    });

    // Create a TransformStream to handle the streaming
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              const data = JSON.stringify({
                choices: [{ delta: { content } }],
              });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
          }

          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        } catch (error) {
          console.error("Streaming error:", error);
          controller.error(error);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}

// GET - Not needed in demo mode
export async function GET() {
  return new Response(JSON.stringify({ conversations: [] }), {
    headers: { "Content-Type": "application/json" },
  });
}
