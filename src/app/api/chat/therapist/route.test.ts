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

const PATH = "/api/chat/therapist";

describe("POST /api/chat/therapist", () => {
  beforeEach(() => {
    create.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("tells the model the parent's name and that they are still alive", async () => {
    create.mockResolvedValue(fakeCompletionStream(["That sounds exhausting."]));

    const response = await POST(
      chatRequest(PATH, {
        message: "I am having a hard day.",
        history: [],
        profile: hospiceProfile,
      })
    );

    expect(response.status).toBe(200);
    const prompt = systemPromptFrom(create);
    expect(prompt).toContain("Their parent (Walter) is still alive");
    expect(prompt).not.toContain("Mom");
  });

  it("assumes nothing about the parent when the browser sends no profile", async () => {
    create.mockResolvedValue(fakeCompletionStream(["I'm here."]));

    await POST(chatRequest(PATH, { message: "I am having a hard day." }));

    const prompt = systemPromptFrom(create);
    expect(prompt).not.toContain("Mom");
    expect(prompt).not.toContain("Walter");
  });

  it("returns a 500 when the OpenAI request fails", async () => {
    create.mockRejectedValue(new Error("OpenAI request timed out"));

    const response = await POST(
      chatRequest(PATH, { message: "I am having a hard day.", profile: hospiceProfile })
    );

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Internal server error" });
  });
});
