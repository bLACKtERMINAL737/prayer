import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_DEFAULT, FALLBACK_INTRO, GUIDE } from "@/lib/salah-ai";

const create = vi.fn();

class MockAPIError extends Error {
  constructor(
    public status: number,
    message: string,
    public type = "invalid_request_error",
    public code: string | null = null
  ) {
    super(message);
  }
}

vi.mock("openai", () => ({
  default: class MockOpenAI {
    static APIError = MockAPIError;
    constructor(public options: { apiKey?: string }) {}
    responses = { create };
  }
}));

const { POST } = await import("@/app/api/salah-ai/route");

function jsonRequest(body: unknown): Request {
  return new Request("http://localhost/api/salah-ai", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  });
}

describe("POST /api/salah-ai", () => {
  beforeEach(() => {
    create.mockReset();
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
  });

  afterEach(() => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
  });

  it("returns 400 when the body is not valid JSON", async () => {
    const request = new Request("http://localhost/api/salah-ai", { method: "POST", body: "not json" });
    const response = await POST(request);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "Could not read the request body." });
  });

  it("returns 400 when no usable message is present", async () => {
    for (const body of [{}, { messages: [] }, { messages: [{ role: "system", content: "hi" }] }]) {
      const response = await POST(jsonRequest(body));
      expect(response.status).toBe(400);
      await expect(response.json()).resolves.toEqual({ error: "Please enter a question." });
    }
    expect(create).not.toHaveBeenCalled();
  });

  it("answers from the offline knowledge engine when no API key is set", async () => {
    const response = await POST(jsonRequest({ messages: [{ role: "user", content: "How do I make wudu?" }] }));
    expect(response.status).toBe(200);
    const payload = (await response.json()) as { text: string; fallback: boolean };
    expect(payload.fallback).toBe(true);
    expect(payload.text).toContain(FALLBACK_INTRO);
    expect(payload.text).toContain("Wudu is washing");
    expect(create).not.toHaveBeenCalled();
  });

  it("uses the last user message for the offline answer", async () => {
    const response = await POST(
      jsonRequest({
        messages: [
          { role: "user", content: "How do I make wudu?" },
          { role: "assistant", content: "Like this." },
          { role: "user", content: "And the weather?" }
        ]
      })
    );
    const payload = (await response.json()) as { text: string };
    expect(payload.text).toContain(FALLBACK_DEFAULT);
  });

  it("calls the model with the guide, sanitized messages and default model", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    create.mockResolvedValue({ output_text: "Fajr is before sunrise." });

    const response = await POST(jsonRequest({ messages: [{ role: "user", content: "  When is Fajr?  " }] }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ text: "Fajr is before sunrise." });
    expect(create).toHaveBeenCalledWith({
      model: "gpt-4o-mini",
      instructions: GUIDE,
      input: [{ role: "user", content: "When is Fajr?" }],
      max_output_tokens: 650,
      store: false
    });
  });

  it("honours OPENAI_MODEL when set", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    process.env.OPENAI_MODEL = "gpt-5-mini";
    create.mockResolvedValue({ output_text: "ok" });

    await POST(jsonRequest({ messages: [{ role: "user", content: "salam" }] }));

    expect(create.mock.calls[0][0]).toMatchObject({ model: "gpt-5-mini" });
  });

  it("falls back to the knowledge engine when the model responds with empty text", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    create.mockResolvedValue({ output_text: "   " });

    const response = await POST(jsonRequest({ messages: [{ role: "user", content: "When is Fajr?" }] }));

    expect(response.status).toBe(200);
    const payload = (await response.json()) as { text: string; fallback: boolean; reason: string };
    expect(payload.fallback).toBe(true);
    expect(payload.reason).toBe("empty_response");
    expect(payload.text).toContain("Fajr is the two-rak'ah");
  });

  it("propagates a credential failure instead of hiding it behind a fallback answer", async () => {
    process.env.OPENAI_API_KEY = "bad-key";
    create.mockRejectedValue(new MockAPIError(401, "invalid api key"));

    const response = await POST(jsonRequest({ messages: [{ role: "user", content: "Tell me about zakat" }] }));

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      error: "Salah AI is misconfigured. Please check the server credentials."
    });
  });

  it("falls back to the knowledge engine when the model call fails", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    create.mockRejectedValue(new Error("rate limited"));

    const response = await POST(jsonRequest({ messages: [{ role: "user", content: "Tell me about zakat" }] }));

    expect(response.status).toBe(200);
    const payload = (await response.json()) as { text: string; fallback: boolean; reason: string };
    expect(payload.fallback).toBe(true);
    expect(payload.reason).toBe("upstream_error");
    expect(payload.text).toContain("2.5%");
  });
});
