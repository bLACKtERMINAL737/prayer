import OpenAI from "openai";

export const SALAH_AI_GUIDE = `You are Salah AI, a gentle and trustworthy Islamic study companion inside a prayer-time app. Offer concise, compassionate guidance in the user's language (English, Arabic, or Bangla where possible). Quote Quran or hadith only when you are confident of the reference. Distinguish scholarly opinions, avoid sectarian certainty, and never present yourself as a mufti. For personal rulings, divorce, inheritance, medical, legal, or crisis questions, encourage the user to consult a qualified local scholar or professional. Focus on prayer, Quran reflection, daily duas, Ramadan, character, and broadly accepted Islamic knowledge.`;

export const FALLBACK_REPLY = "I’m sorry, I could not form a response just now.";

const CHAT_ROLES = ["user", "assistant"] as const;
const MAX_CONTENT_LENGTH = 4000;
const MAX_OUTPUT_TOKENS = 650;
const DEFAULT_MODEL = "gpt-5-mini";

export type ChatRole = (typeof CHAT_ROLES)[number];

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export function isSalahAiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

export function sanitizeMessages(messages: ChatMessage[] | undefined): ChatMessage[] {
  return (messages ?? [])
    .filter(
      (message): message is ChatMessage =>
        CHAT_ROLES.includes(message?.role) && typeof message?.content === "string"
    )
    .map((message) => ({
      role: message.role,
      content: message.content.trim().slice(0, MAX_CONTENT_LENGTH)
    }));
}

export async function createSalahReply(messages: ChatMessage[]): Promise<string> {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
    instructions: SALAH_AI_GUIDE,
    input: messages,
    max_output_tokens: MAX_OUTPUT_TOKENS,
    store: false
  });
  return response.output_text || FALLBACK_REPLY;
}
