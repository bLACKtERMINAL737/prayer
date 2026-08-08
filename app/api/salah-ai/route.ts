import OpenAI from "openai";
import { NextResponse } from "next/server";
import { GUIDE, sanitizeMessages, type ChatMessage } from "@/lib/salah-ai";
import { jsonError, knowledgeFallback } from "@/lib/http";

const EMPTY_RESPONSE_TEXT = "I’m sorry, I could not form a response just now.";

export async function POST(request: Request) {
  let messages: ChatMessage[];
  try {
    const body = (await request.json()) as { messages?: unknown };
    messages = sanitizeMessages(body?.messages);
  } catch {
    return jsonError("Could not read the request body.", 400);
  }

  if (!messages.length) {
    return jsonError("Please enter a question.", 400);
  }

  const lastMessage = messages[messages.length - 1].content;

  if (!process.env.OPENAI_API_KEY) {
    return knowledgeFallback(lastMessage);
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
    return NextResponse.json({ text: response.output_text || EMPTY_RESPONSE_TEXT });
  } catch {
    return knowledgeFallback(lastMessage);
  }
}
