import { NextResponse } from "next/server";
import { answerFromKnowledge } from "@/lib/salah-ai";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export function knowledgeFallback(question: string) {
  return NextResponse.json({ text: answerFromKnowledge(question), fallback: true });
}
