import OpenAI from "openai";
import { NextResponse } from "next/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const guide = `You are Salah AI, a gentle and trustworthy Islamic study companion inside a prayer-time app. Offer concise, compassionate guidance in the user's language (English, Arabic, or Bangla where possible). Quote Quran or hadith only when you are confident of the reference. Distinguish scholarly opinions, avoid sectarian certainty, and never present yourself as a mufti. For personal rulings, divorce, inheritance, medical, legal, or crisis questions, encourage the user to consult a qualified local scholar or professional. Focus on prayer, Quran reflection, daily duas, Ramadan, character, and broadly accepted Islamic knowledge.`;

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { role?: unknown; content?: unknown };
  return (
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.content === "string"
  );
}

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Salah AI is not configured yet. Add OPENAI_API_KEY to enable conversations." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch (error) {
    console.error("[salah-ai] invalid JSON body", error);
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const rawMessages = (body as { messages?: unknown })?.messages;
  if (rawMessages !== undefined && !Array.isArray(rawMessages)) {
    return NextResponse.json({ error: "`messages` must be an array." }, { status: 400 });
  }

  const messages: ChatMessage[] = (rawMessages ?? [])
    .filter(isChatMessage)
    .map((message) => ({ role: message.role, content: message.content.trim().slice(0, 4000) }))
    .filter((message) => message.content.length > 0);

  if (!messages.length) {
    return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
  }

  try {
    const client = new OpenAI({ apiKey });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      instructions: guide,
      input: messages,
      max_output_tokens: 650,
      store: false
    });

    const text = response.output_text?.trim();
    if (!text) {
      console.error("[salah-ai] model returned an empty response", { id: response.id });
      return NextResponse.json(
        { error: "Salah AI could not form a response just now. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ text });
  } catch (error) {
    if (error instanceof OpenAI.APIError) {
      console.error("[salah-ai] OpenAI API error", {
        status: error.status,
        type: error.type,
        code: error.code,
        message: error.message
      });

      if (error.status === 429) {
        return NextResponse.json(
          { error: "Salah AI is busy right now. Please try again in a moment." },
          { status: 429 }
        );
      }
      if (error.status === 401 || error.status === 403) {
        return NextResponse.json(
          { error: "Salah AI is misconfigured. Please check the server credentials." },
          { status: 503 }
        );
      }
      if (error.status === 400) {
        return NextResponse.json({ error: "Salah AI could not process that request." }, { status: 400 });
      }
      return NextResponse.json(
        { error: "Salah AI is unavailable right now. Please try again shortly." },
        { status: 502 }
      );
    }

    console.error("[salah-ai] unexpected failure", error);
    return NextResponse.json(
      { error: "Something went wrong while contacting Salah AI. Please try again." },
      { status: 500 }
    );
  }
}
