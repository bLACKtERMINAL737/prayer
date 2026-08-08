"use client";

import { useState } from "react";

type Message = {
  role: "user" | "assistant";
  content: string;
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || pending) return;

    const next: Message[] = [...messages, { role: "user", content: question }];
    setMessages(next);
    setDraft("");
    setError(null);
    setPending(true);

    try {
      const response = await fetch("/api/salah", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next })
      });
      const data = (await response.json()) as { text?: string; error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      if (data.text) {
        setMessages([...next, { role: "assistant", content: data.text }]);
      }
    } catch {
      setError("Could not reach Salah AI. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "2rem 1rem" }}>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.25rem" }}>Salah AI</h1>
      <p style={{ color: "#94a3b8", marginTop: 0 }}>
        Ask about prayer, wudu, fasting, duas, or Quran reflection.
      </p>

      <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
        {messages.map((message, index) => (
          <li
            key={`${message.role}-${index}`}
            style={{
              background: message.role === "user" ? "#1e293b" : "#132b3d",
              borderRadius: 12,
              padding: "0.75rem 1rem",
              whiteSpace: "pre-wrap"
            }}
          >
            <strong style={{ display: "block", fontSize: "0.75rem", color: "#94a3b8" }}>
              {message.role === "user" ? "You" : "Salah AI"}
            </strong>
            {message.content}
          </li>
        ))}
      </ul>

      {error ? <p style={{ color: "#fca5a5" }}>{error}</p> : null}

      <form onSubmit={send} style={{ display: "flex", gap: "0.5rem", marginTop: "1rem" }}>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="How many rak'ahs is Maghrib?"
          aria-label="Your question"
          style={{
            flex: 1,
            padding: "0.75rem",
            borderRadius: 10,
            border: "1px solid #334155",
            background: "#0b1220",
            color: "inherit"
          }}
        />
        <button
          type="submit"
          disabled={pending || draft.trim().length === 0}
          style={{
            padding: "0.75rem 1.25rem",
            borderRadius: 10,
            border: "none",
            background: "#22d3ee",
            color: "#04202b",
            fontWeight: 600,
            cursor: "pointer"
          }}
        >
          {pending ? "Thinking…" : "Ask"}
        </button>
      </form>
    </main>
  );
}
