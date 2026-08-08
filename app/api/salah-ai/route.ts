import OpenAI from "openai";
import { NextResponse } from "next/server";
import { GUIDE, answerFromKnowledge, sanitizeMessages, type ChatMessage } from "@/lib/salah-ai";
import { RATE_LIMIT_WINDOW_MS, clientKey, rateLimited } from "@/lib/rate-limit";

type FallbackReason = "not_configured" | "empty_response" | "upstream_error";

const MAX_BODY_BYTES = 32 * 1024;
const NO_STORE = { "cache-control": "no-store" } as const;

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

function knowledgeFallback(question: string, reason: FallbackReason) {
  return NextResponse.json(
    { text: answerFromKnowledge(question), fallback: true, reason },
    { headers: NO_STORE }
  );
}

export async function POST(request: Request) {
  if (rateLimited(clientKey(request))) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429, headers: { ...NO_STORE, "retry-after": String(RATE_LIMIT_WINDOW_MS / 1000) } }
    );
  }

  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body is too large." }, { status: 413, headers: NO_STORE });
  }

  let messages: ChatMessage[];
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "Request body is too large." }, { status: 413, headers: NO_STORE });
    }
    const body = JSON.parse(raw) as { messages?: unknown };
    messages = sanitizeMessages(body?.messages);
  } catch (error) {
    logFailure("could not read the request body", error);
    return NextResponse.json({ error: "Could not read the request body." }, { status: 400, headers: NO_STORE });
  }

  if (!messages.length) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400, headers: NO_STORE });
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
      return NextResponse.json(
        { error: "Salah AI is misconfigured. Please check the server credentials." },
        { status: 503, headers: NO_STORE }
      );
    }

    return knowledgeFallback(lastMessage, "upstream_error");
  }
}
