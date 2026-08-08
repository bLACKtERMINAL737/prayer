import { NextResponse } from "next/server";
import { jsonError } from "./lib/http";
import { ChatMessage, createSalahReply, isSalahAiConfigured, sanitizeMessages } from "./lib/salah-ai";

export async function POST(request: Request) {
  if (!isSalahAiConfigured()) {
    return jsonError(
      "Salah AI is not configured yet. Add OPENAI_API_KEY to enable conversations.",
      503
    );
  }
  try {
    const body = (await request.json()) as { messages?: ChatMessage[] };
    const messages = sanitizeMessages(body.messages);
    if (!messages.length) {
      return jsonError("Please enter a question.", 400);
    }
    return NextResponse.json({ text: await createSalahReply(messages) });
  } catch {
    return jsonError("Salah AI could not answer right now. Please try again.", 500);
  }
}
