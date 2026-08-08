import OpenAI from "openai";
import { NextResponse } from "next/server";
import { answerOffline } from "./knowledge";

const guide = `You are Salah AI, a gentle and trustworthy Islamic study companion inside a prayer-time app. Offer concise, compassionate guidance in the user's language (English, Arabic, or Bangla where possible). Quote Quran or hadith only when you are confident of the reference. Distinguish scholarly opinions, avoid sectarian certainty, and never present yourself as a mufti. For personal rulings, divorce, inheritance, medical, legal, or crisis questions, encourage the user to consult a qualified local scholar or professional. Focus on prayer, Quran reflection, daily duas, Ramadan, character, and broadly accepted Islamic knowledge.`;

const MAX_TURNS = 20;
const MAX_MESSAGE_CHARS = 4000;
const MAX_TOTAL_CHARS = 24000;
const REQUEST_TIMEOUT_MS = 30000;

type ChatRole = "user" | "assistant";

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

const fallbackText = "I'm sorry, I could not form a response just now.";

let client: OpenAI | null = null;

function getClient(apiKey: string): OpenAI {
  if (!client) {
    client = new OpenAI({ apiKey, timeout: REQUEST_TIMEOUT_MS });
  }
  return client;
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const { role, content } = value as { role?: unknown; content?: unknown };
  return (role === "user" || role === "assistant") && typeof content === "string";
}

function normalizeMessages(input: unknown): ChatMessage[] {
  if (!Array.isArray(input)) return [];

  const trimmed = input
    .filter(isChatMessage)
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, MAX_MESSAGE_CHARS)
    }))
    .filter((message) => message.content.length > 0)
    .slice(-MAX_TURNS);

  // Keep the most recent turns that fit the aggregate budget.
  const budgeted: ChatMessage[] = [];
  let total = 0;
  for (let index = trimmed.length - 1; index >= 0; index -= 1) {
    const message = trimmed[index];
    if (total + message.content.length > MAX_TOTAL_CHARS) break;
    total += message.content.length;
    budgeted.unshift(message);
  }
  return budgeted;
}

export async function POST(request: Request) {
  let messages: ChatMessage[];
  try {
    const body = (await request.json()) as { messages?: unknown };
    messages = normalizeMessages(body?.messages);
  } catch {
    return NextResponse.json({ error: "Could not read the request body." }, { status: 400 });
  }

  if (!messages.length) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user");
  if (!lastUserMessage) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ text: answerOffline(lastUserMessage.content), offline: true });
  }

  try {
    const response = await getClient(apiKey).responses.create(
      {
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        instructions: guide,
        input: messages,
        max_output_tokens: 650,
        store: false
      },
      { signal: request.signal }
    );
    return NextResponse.json({ text: response.output_text || fallbackText });
  } catch (error) {
    if (request.signal.aborted) {
      return new NextResponse(null, { status: 499 });
    }
    console.error("Salah AI request failed", error);
    return NextResponse.json(
      { text: answerOffline(lastUserMessage.content), offline: true },
      { status: 200 }
    );
  }
}
