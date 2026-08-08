import OpenAI from "openai";
import { NextResponse } from "next/server";
import { GUIDE, answerFromKnowledge, sanitizeMessages, type ChatMessage } from "@/lib/salah-ai";
import { RATE_LIMIT_WINDOW_MS, clientKey, rateLimited } from "@/lib/rate-limit";

const EMPTY_RESPONSE_TEXT = "I’m sorry, I could not form a response just now.";
const MAX_BODY_BYTES = 32 * 1024;
const NO_STORE = { "cache-control": "no-store" } as const;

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
  } catch {
    return NextResponse.json({ error: "Could not read the request body." }, { status: 400, headers: NO_STORE });
  }

  if (!messages.length) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400, headers: NO_STORE });
  }

  const lastMessage = messages[messages.length - 1].content;

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ text: answerFromKnowledge(lastMessage), fallback: true }, { headers: NO_STORE });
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
    return NextResponse.json({ text: response.output_text || EMPTY_RESPONSE_TEXT }, { headers: NO_STORE });
  } catch (error) {
    console.error("Salah AI model call failed", error);
    return NextResponse.json({ text: answerFromKnowledge(lastMessage), fallback: true }, { headers: NO_STORE });
  }
}
