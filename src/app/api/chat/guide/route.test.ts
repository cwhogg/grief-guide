import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  chatRequest,
  fakeCompletionStream,
  hospiceProfile,
  systemPromptFrom,
} from "@/test/chat-route-helpers";

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock("@/lib/openai/client", () => ({
  openai: { chat: { completions: { create } } },
}));

import { POST } from "./route";

const PATH = "/api/chat/guide";

describe("POST /api/chat/guide", () => {
  beforeEach(() => {
    create.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("tells the model about the parent, state and stage from onboarding", async () => {
    create.mockResolvedValue(fakeCompletionStream(["Let's start ", "with one thing."]));

    const response = await POST(
      chatRequest(PATH, {
        message: "What should I do first?",
        history: [],
        profile: hospiceProfile,
      })
    );

    expect(response.status).toBe(200);
    const prompt = systemPromptFrom(create);
    expect(prompt).toContain("**Their parent's name:** Walter");
    expect(prompt).toContain("**State where their parent lives:** Texas");
    expect(prompt).toContain("Parent is still alive (anticipating death)");
    expect(prompt).not.toContain("Mom");
    expect(prompt).not.toContain("California");
  });

  it("gives the model the task list for that stage", async () => {
    create.mockResolvedValue(fakeCompletionStream(["Okay."]));

    await POST(
      chatRequest(PATH, { message: "What matters most right now?", profile: hospiceProfile })
    );

    const prompt = systemPromptFrom(create);
    // Task-list lines look like "[ ] Title (id: task-id)".
    expect(prompt).toContain("Find out if Power of Attorney exists (id: find-or-create-poa)");
    expect(prompt).not.toContain("(id: handle-immediate-arrangements)");
  });

  it("keeps the model practical: no therapist framing in its instructions", async () => {
    create.mockResolvedValue(fakeCompletionStream(["Okay."]));

    await POST(chatRequest(PATH, { message: "This is a lot to deal with.", profile: hospiceProfile }));

    const prompt = systemPromptFrom(create);
    expect(prompt).not.toMatch(/emotional support/i);
    expect(prompt).not.toContain("say 'I need to talk'");
    expect(prompt).toContain("not a counselor");
  });

  it("streams the model's reply back to the browser", async () => {
    create.mockResolvedValue(fakeCompletionStream(["Let's start ", "with one thing."]));

    const response = await POST(
      chatRequest(PATH, { message: "What should I do first?", profile: hospiceProfile })
    );
    const text = await response.text();

    expect(response.headers.get("Content-Type")).toBe("text/event-stream");
    expect(text).toContain('"content":"Let\'s start "');
    expect(text).toContain('"content":"with one thing."');
    expect(text).toContain("data: [DONE]");
  });

  it("assumes nothing about the parent when the browser sends no profile", async () => {
    create.mockResolvedValue(fakeCompletionStream(["Okay."]));

    await POST(chatRequest(PATH, { message: "What should I do first?" }));

    const prompt = systemPromptFrom(create);
    expect(prompt).not.toContain("Mom");
    expect(prompt).not.toContain("California");
    expect(prompt).not.toContain("**Their parent's name:**");
  });

  it("returns a 500 when the OpenAI request fails", async () => {
    create.mockRejectedValue(new Error("OpenAI request timed out"));

    const response = await POST(
      chatRequest(PATH, { message: "What should I do first?", profile: hospiceProfile })
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Internal server error" });
  });

  it("returns a 400 and does not call OpenAI when the message is empty", async () => {
    const response = await POST(chatRequest(PATH, { message: "   ", profile: hospiceProfile }));

    expect(response.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
});
