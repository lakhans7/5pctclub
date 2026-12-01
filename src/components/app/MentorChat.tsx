"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  pending?: boolean;
  failed?: boolean;
}

/**
 * Mentor chat (IMPLEMENTATION_SPEC §4.2). Append user message → clear input →
 * scroll → typing indicator → stream the reply in. Input disabled in flight.
 * On failure the user's message stays with a retry affordance.
 */
export function MentorChat({ opener }: { opener: string }) {
  const [messages, setMessages] = useState<Msg[]>([
    { id: "opener", role: "assistant", content: opener },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load history on open.
  useEffect(() => {
    fetch("/api/v1/mentor/sessions/current")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          setMessages(
            data.messages.map(
              (m: { id: string; role: string; content: string }) => ({
                id: m.id,
                role: m.role === "assistant" ? "assistant" : "user",
                content: m.content,
              }),
            ),
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const userMsg: Msg = { id: `u-${Date.now()}`, role: "user", content: trimmed };
    const assistantId = `a-${Date.now()}`;
    setMessages((m) => [
      ...m,
      userMsg,
      { id: assistantId, role: "assistant", content: "", pending: true },
    ]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/v1/mentor/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error?.message ?? "Request failed");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let acc = "";

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const payload = line.replace(/^data: /, "").trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload);
            if (parsed.delta) {
              acc += parsed.delta;
              setMessages((m) =>
                m.map((msg) =>
                  msg.id === assistantId
                    ? { ...msg, content: acc, pending: false }
                    : msg,
                ),
              );
            }
          } catch {
            /* ignore partial */
          }
        }
      }
      setMessages((m) =>
        m.map((msg) =>
          msg.id === assistantId ? { ...msg, pending: false } : msg,
        ),
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong";
      setMessages((m) =>
        m
          .filter((msg) => msg.id !== assistantId)
          .map((msg) =>
            msg.id === userMsg.id ? { ...msg, failed: true } : msg,
          )
          .concat({
            id: `e-${Date.now()}`,
            role: "assistant",
            content: message,
            failed: true,
          }),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-[var(--radius-2xl)] border border-border bg-surface">
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              "flex gap-2.5",
              m.role === "user" ? "flex-row-reverse" : "flex-row",
            )}
          >
            {m.role === "assistant" ? (
              <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-indigo-soft text-[10px] font-semibold text-indigo">
                AI
              </span>
            ) : (
              <Avatar name="You" size={26} />
            )}
            <div
              className={cn(
                "max-w-[88%] whitespace-pre-wrap rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed",
                m.role === "user"
                  ? "bg-indigo text-white"
                  : m.failed
                    ? "bg-danger-soft text-danger"
                    : "bg-border-soft text-text",
              )}
            >
              {m.pending ? <TypingDots /> : m.content}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-border p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
          placeholder="Ask about a concept, a design, or an interview…"
          className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-border bg-bg px-3 py-2 text-[13.5px] outline-none focus:border-indigo disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="shrink-0 rounded-[var(--radius-md)] bg-text px-3.5 py-2 text-[13px] font-semibold text-bg disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </div>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex gap-1 py-1" aria-label="Mentor is typing">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 animate-bounce rounded-full bg-text-faint"
          style={{ animationDelay: `${i * 0.2}s`, animationDuration: "1.2s" }}
        />
      ))}
    </span>
  );
}
