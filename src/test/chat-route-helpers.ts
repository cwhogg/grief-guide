// Shared fixtures for the chat route tests.
import { expect } from "vitest";

export const hospiceProfile = {
  full_name: null,
  onboarding_completed: true,
  grief_stage: "anticipating",
  user_role: "executor",
  state: "Texas",
  deceased_name: "Walter",
  deceased_had_spouse: false,
  knows_will_status: "yes",
  knows_trust_status: "yes",
  knows_property_status: "yes",
  knows_accounts_status: "yes",
  knows_insurance_status: "yes",
  has_surviving_parent: false,
  number_of_siblings: 0,
  check_in_frequency: "weekly",
};

export function chatRequest(path: string, body: unknown): Request {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// Mimics the async-iterable stream the OpenAI SDK returns for stream: true.
export async function* fakeCompletionStream(parts: string[]) {
  for (const content of parts) {
    yield { choices: [{ delta: { content } }] };
  }
}

interface ChatCompletionCall {
  messages: Array<{ role: string; content: string }>;
}

// The system prompt passed to the (mocked) OpenAI client on its first call.
export function systemPromptFrom(create: { mock: { calls: unknown[][] } }): string {
  const firstCall = create.mock.calls[0][0] as ChatCompletionCall;
  expect(firstCall.messages[0].role).toBe("system");
  return firstCall.messages[0].content;
}
