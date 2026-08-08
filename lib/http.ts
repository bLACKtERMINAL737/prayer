import { NextResponse } from "next/server";
import { answerFromKnowledge } from "@/lib/salah-ai";

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export type FallbackReason = "not_configured" | "empty_response" | "upstream_error";

export function knowledgeFallback(question: string, reason: FallbackReason) {
  return NextResponse.json({ text: answerFromKnowledge(question), fallback: true, reason });
}
