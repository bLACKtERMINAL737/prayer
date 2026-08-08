import OpenAI from "openai";
import { NextResponse } from "next/server";
import { GUIDE, sanitizeMessages, type ChatMessage } from "@/lib/salah-ai";
import { NO_STORE, jsonError, knowledgeFallback } from "@/lib/http";
import { RATE_LIMIT_WINDOW_MS, clientKey, rateLimited } from "@/lib/rate-limit";

const MAX_BODY_BYTES = 32 * 1024;

function logFailure(context: string, error: unknown): void {
  if (error instanceof OpenAI.APIError) {
    console.error(`[salah-ai] ${context}`, {
      status: error.status,
      type: error.type,
      code: error.code,
      message: error.message
    });
    return;
  }
  console.error(`[salah-ai] ${context}`, error);
}

export async function POST(request: Request) {
  if (rateLimited(clientKey(request))) {
    return jsonError("Too many requests. Please wait a moment and try again.", 429, {
      "retry-after": String(RATE_LIMIT_WINDOW_MS / 1000)
    });
  }

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return jsonError("Request body is too large.", 413);
  }

  let messages: ChatMessage[];
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return jsonError("Request body is too large.", 413);
    }
    const body = JSON.parse(raw) as { messages?: unknown };
    messages = sanitizeMessages(body?.messages);
  } catch (error) {
    logFailure("could not read the request body", error);
    return jsonError("Could not read the request body.", 400);
  }

  if (!messages.length) {
    return jsonError("Please enter a question.", 400);
  }

  const lastMessage = messages[messages.length - 1].content;

  if (!process.env.OPENAI_API_KEY) {
    return knowledgeFallback(lastMessage, "not_configured");
  }

  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      instructions: GUIDE,
      input: messages,
      max_output_tokens: 650,
      store: false
    });

    const text = response.output_text?.trim();
    if (!text) {
      logFailure("model returned no output text", { id: response.id });
      return knowledgeFallback(lastMessage, "empty_response");
    }

    return NextResponse.json({ text }, { headers: NO_STORE });
  } catch (error) {
    logFailure("model call failed", error);

    if (error instanceof OpenAI.APIError && (error.status === 401 || error.status === 403)) {
      return jsonError("Salah AI is misconfigured. Please check the server credentials.", 503);
    }

    return knowledgeFallback(lastMessage, "upstream_error");
  }
}
