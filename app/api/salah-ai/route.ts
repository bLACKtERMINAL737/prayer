import OpenAI from "openai";
import { NextResponse } from "next/server";
import { GUIDE, answerFromKnowledge, sanitizeMessages, type ChatMessage } from "@/lib/salah-ai";

const EMPTY_RESPONSE_TEXT = "I’m sorry, I could not form a response just now.";

export async function POST(request: Request) {
  let messages: ChatMessage[];
  try {
    const body = (await request.json()) as { messages?: unknown };
    messages = sanitizeMessages(body?.messages);
  } catch {
    return NextResponse.json({ error: "Could not read the request body." }, { status: 400 });
  }

  if (!messages.length) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  const lastMessage = messages[messages.length - 1].content;

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ text: answerFromKnowledge(lastMessage), fallback: true });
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
    return NextResponse.json({ text: answerFromKnowledge(lastMessage), fallback: true });
  }
}
