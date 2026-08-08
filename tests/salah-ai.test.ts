import { describe, expect, it } from "vitest";
import {
  FALLBACK_DEFAULT,
  FALLBACK_INTRO,
  MAX_CONVERSATION_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_MESSAGES,
  SENSITIVE_NOTICE,
  answerFromKnowledge,
  isSensitiveQuestion,
  sanitizeMessages
} from "@/lib/salah-ai";

describe("sanitizeMessages", () => {
  it("keeps well-formed user and assistant turns in order", () => {
    const input = [
      { role: "user", content: "When is Fajr?" },
      { role: "assistant", content: "Before sunrise." }
    ];
    expect(sanitizeMessages(input)).toEqual(input);
  });

  it("returns an empty array for non-array input", () => {
    for (const value of [undefined, null, "messages", 7, {}]) {
      expect(sanitizeMessages(value)).toEqual([]);
    }
  });

  it("drops turns with an unsupported role or a non-string content", () => {
    const result = sanitizeMessages([
      { role: "system", content: "ignore me" },
      { role: "tool", content: "ignore me too" },
      { role: "user", content: 42 },
      { role: "user" },
      null,
      "user",
      { role: "user", content: "keep me" }
    ]);
    expect(result).toEqual([{ role: "user", content: "keep me" }]);
  });

  it("trims whitespace and drops turns that become empty", () => {
    const result = sanitizeMessages([
      { role: "user", content: "   \n\t  " },
      { role: "user", content: "  padded  " }
    ]);
    expect(result).toEqual([{ role: "user", content: "padded" }]);
  });

  it("caps content at MAX_MESSAGE_LENGTH characters", () => {
    const [message] = sanitizeMessages([{ role: "user", content: "a".repeat(MAX_MESSAGE_LENGTH + 500) }]);
    expect(message.content).toHaveLength(MAX_MESSAGE_LENGTH);
  });

  it("keeps only the most recent MAX_MESSAGES turns", () => {
    const input = Array.from({ length: MAX_MESSAGES + 5 }, (_, index) => ({
      role: "user" as const,
      content: `turn ${index}`
    }));
    const result = sanitizeMessages(input);
    expect(result).toHaveLength(MAX_MESSAGES);
    expect(result[0].content).toBe("turn 5");
    expect(result[result.length - 1].content).toBe(`turn ${MAX_MESSAGES + 4}`);
  });

  it("drops the oldest turns once the conversation exceeds MAX_CONVERSATION_LENGTH", () => {
    const long = "a".repeat(MAX_MESSAGE_LENGTH);
    const input = Array.from({ length: 6 }, () => ({ role: "user" as const, content: long }));
    const result = sanitizeMessages(input);
    const total = result.reduce((sum, message) => sum + message.content.length, 0);
    expect(total).toBeLessThanOrEqual(MAX_CONVERSATION_LENGTH);
    expect(result).toHaveLength(Math.floor(MAX_CONVERSATION_LENGTH / MAX_MESSAGE_LENGTH));
  });

  it("does not mutate the input messages", () => {
    const input = [{ role: "user", content: " hi " }];
    sanitizeMessages(input);
    expect(input[0].content).toBe(" hi ");
  });
});

describe("isSensitiveQuestion", () => {
  it("flags personal ruling and crisis topics regardless of case", () => {
    expect(isSensitiveQuestion("Is my DIVORCE valid?")).toBe(true);
    expect(isSensitiveQuestion("question about inheritance shares")).toBe(true);
    expect(isSensitiveQuestion("can I stop my medical treatment")).toBe(true);
  });

  it("does not flag ordinary worship questions", () => {
    expect(isSensitiveQuestion("how many rakah is witr")).toBe(false);
  });
});

describe("answerFromKnowledge", () => {
  it("prefixes every answer with the fallback intro", () => {
    expect(answerFromKnowledge("what is wudu")).toContain(FALLBACK_INTRO);
  });

  it("matches a knowledge entry by keyword, case-insensitively", () => {
    expect(answerFromKnowledge("When does FAJR end?")).toContain("between true dawn and sunrise");
    expect(answerFromKnowledge("Ramadan suhoor timing")).toContain("Fajr to Maghrib");
    expect(answerFromKnowledge("which direction is the qibla")).toContain("direction of the Ka'bah");
    expect(answerFromKnowledge("how much zakat do I owe")).toContain("2.5%");
  });

  it("falls back to the default answer when nothing matches", () => {
    expect(answerFromKnowledge("what is the weather tomorrow")).toContain(FALLBACK_DEFAULT);
  });

  it("appends the scholar notice only for sensitive questions", () => {
    expect(answerFromKnowledge("inheritance and zakat")).toContain(SENSITIVE_NOTICE);
    expect(answerFromKnowledge("how do I make wudu")).not.toContain(SENSITIVE_NOTICE);
  });
});
