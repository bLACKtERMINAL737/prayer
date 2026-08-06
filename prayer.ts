Review
import OpenAI from "openai";
import { NextResponse } from "next/server";
const guide = `You are Salah AI, a gentle and trustworthy Islamic study companion inside a prayer-time app. Offer concise, compassionate guidance in the user's language (English, Arabic, or Bangla where possible). Quote Quran or hadith only when you are confident of the reference. Distinguish scholarly opinions, avoid sectarian certainty, and never present yourself as a mufti. For personal rulings, divorce, inheritance, medical, legal, or crisis questions, encourage the user to consult a qualified local scholar or professional. Focus on prayer, Quran reflection, daily duas, Ramadan, character, and broadly accepted Islamic knowledge.`;
export async function POST(request: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: "Salah AI is not configured yet. Add OPENAI_API_KEY to enable conversations." },
      { status: 503 }
    );
  }
  try {
    const body = await request.json() as { messages?: ChatMessage[] };
    const body = (await request.json()) as { messages?: ChatMessage[] };
    const messages = (body.messages ?? [])
      .filter((message) => ["user", "assistant"].includes(message.role) && typeof message.content === "string")
      .map((message) => ({ role: message.role, content: message.content.trim().slice(0, 4000) }))
    if (!messages.length) return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-5-mini",
      instructions: guide,
      input: messages,
      max_output_tokens: 650,
      store: false
    });
    if (process.env.OPENAI_API_KEY) {
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
      const response = await client.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        instructions: guide,
        input: messages,
        max_output_tokens: 650,
        store: false
      });
    return NextResponse.json({ text: response.output_text || "I’m sorry, I could not form a response just now." });
      return NextResponse.json({ text: response.output_text || "I’m sorry, I could not form a response just now." });
    }
    // Smart Knowledge Engine Fallback when OPENAI_API_KEY is not configured
    const lastMessage = messages[messages.length - 1].content.toLowerCase();
