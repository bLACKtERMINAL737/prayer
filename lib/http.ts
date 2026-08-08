import { NextResponse } from "next/server";
import { answerFromKnowledge } from "@/lib/salah-ai";

/** Answers are user-specific and must never be shared by a cache. */
export const NO_STORE = { "cache-control": "no-store" } as const;

export function jsonError(message: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json({ error: message }, { status, headers: { ...NO_STORE, ...headers } });
}

export type FallbackReason = "not_configured" | "empty_response" | "upstream_error";

export function knowledgeFallback(question: string, reason: FallbackReason) {
  return NextResponse.json(
    { text: answerFromKnowledge(question), fallback: true, reason },
    { headers: NO_STORE }
  );
}
