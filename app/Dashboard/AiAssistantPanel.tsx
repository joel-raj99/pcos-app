"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { LiveArticle, LiveReferenceSummary } from "@/lib/live-health";

export interface BotMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: "gemini" | "openai" | "live-research";
  sources?: LiveArticle[];
  reference?: LiveReferenceSummary | null;
  timestamp: string;
}

const QUICK_PROMPTS = [
  "Summarize my PCOS profile and next steps",
  "Diet tips for my sugar intake and cravings",
  "How can I manage irregular or painful periods?",
  "Tips to improve sleep, fatigue, and stress",
  "What questions should I ask my gynecologist?",
];

function renderInlineBold(text: string) {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, i) => {
    if (seg.startsWith("**") && seg.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[#3B0A1F]">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    if (seg.startsWith("*") && seg.endsWith("*") && seg.length > 2) {
      return (
        <em key={i} className="italic text-[#8C4B64]">
          {seg.slice(1, -1)}
        </em>
      );
    }
    return <span key={i}>{seg}</span>;
  });
}

function FormattedReply({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-[13.5px] leading-[1.6] text-[#5C1A36]">
      {lines.map((raw, idx) => {
        const line = raw.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith("- ") || line.startsWith("* ")) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#DB2777]" />
              <span>{renderInlineBold(line.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

export default function AiAssistantPanel({
  profileSummary,
  userName,
  initialQuestion,
  onClearInitialQuestion,
  compact = false,
}: {
  profileSummary: Record<string, unknown>;
  userName: string;
  initialQuestion?: string | null;
  onClearInitialQuestion?: () => void;
  compact?: boolean;
}) {
  const firstName = userName.split(/\s+/)[0] || "there";
  const [messages, setMessages] = useState<BotMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      mode: "live-research",
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      content: `Hi **${firstName}**! I'm **Zenvyra AI**, your PCOS wellness assistant.\n\nI read your saved health profile and fetch **live medical studies from PubMed** on the internet to give personalized suggestions. Ask me anything about cycles, nutrition, symptoms, sleep, stress, or preparing for a doctor visit.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);
  const lastAutoSentRef = useRef<string | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendQuestion(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    setError("");
    const userMsg: BotMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: question,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    const nextHistory = [...messages, userMsg].slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: question,
          profile: profileSummary,
          history: nextHistory,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        mode?: "gemini" | "openai" | "live-research";
        sources?: LiveArticle[];
        reference?: LiveReferenceSummary | null;
        error?: string;
      };

      if (!res.ok || !data.reply) {
        setError(data.error || "Unable to reach Zenvyra AI right now.");
        setLoading(false);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply || "",
          mode: data.mode,
          sources: data.sources,
          reference: data.reference,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ]);
    } catch {
      setError("Network error while contacting Zenvyra AI. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (
      initialQuestion &&
      initialQuestion.trim() &&
      lastAutoSentRef.current !== initialQuestion
    ) {
      lastAutoSentRef.current = initialQuestion;
      const t = window.setTimeout(() => {
        void sendQuestion(initialQuestion);
        onClearInitialQuestion?.();
      }, 60);
      return () => window.clearTimeout(t);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendQuestion(input);
  }

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-[24px] border border-[#F3D2DF] bg-white shadow-[0_18px_46px_-28px_rgba(190,24,93,0.3)] ${
        compact ? "h-full" : "min-h-[600px] h-[calc(100dvh-210px)]"
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[#F5D6E3] bg-gradient-to-r from-[#FFF0F6] via-white to-[#FCE7F3] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#F472B6] via-[#EC4899] to-[#DB2777] text-white shadow-[0_8px_18px_-8px_rgba(219,39,119,0.75)]">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
              <path d="m6.3 6.3 2.1 2.1M15.6 15.6l2.1 2.1M17.7 6.3l-2.1 2.1M8.4 15.6l-2.1 2.1" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </span>
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-[#3B0A1F]">
              Zenvyra AI Assistant
            </h2>
            <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#8C4B64]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#DB2777]" />
              Live PubMed research + your personal profile
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            setMessages((prev) => prev.slice(0, 1))
          }
          className="cursor-pointer rounded-xl border border-[#F3D2DF] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#8C4B64] transition hover:bg-[#FFF5F7] hover:text-[#9D174D]"
        >
          Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[90%] rounded-2xl px-4 py-3 sm:max-w-[82%] ${
                msg.role === "user"
                  ? "bg-gradient-to-r from-[#E11D74] to-[#DB2777] text-[13.5px] font-medium text-white shadow-[0_8px_20px_-10px_rgba(219,39,119,0.65)]"
                  : "border border-[#F5D6E3] bg-[#FFF9FB]"
              }`}
            >
              {msg.role === "assistant" ? (
                <>
                  {msg.mode && (
                    <span className="mb-2 inline-flex rounded-full bg-[#FCE7F3] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] text-[#9D174D]">
                      {msg.mode === "gemini"
                        ? "Gemini AI · Live Sources"
                        : msg.mode === "openai"
                        ? "OpenAI · Live Sources"
                        : "Live PubMed + Profile"}
                    </span>
                  )}
                  <FormattedReply text={msg.content} />
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-t border-[#F4D6E2] pt-2.5">
                      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9D174D]">
                        Live internet sources
                      </p>
                      {msg.sources.map((src) => (
                        <a
                          key={src.id}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block rounded-xl border border-[#F3D2DF] bg-white px-3 py-2 text-[12px] transition hover:border-[#E69EC0] hover:bg-[#FFF5F7]"
                        >
                          <p className="font-semibold leading-snug text-[#3B0A1F]">
                            {src.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#8C4B64]">
                            {src.journal} · {src.publishedDate} ↗
                          </p>
                        </a>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p>{msg.content}</p>
              )}
              <p
                className={`mt-1.5 text-[10.5px] ${
                  msg.role === "user" ? "text-right text-white/80" : "text-[#9A5974]"
                }`}
              >
                {msg.timestamp}
              </p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl border border-[#F5D6E3] bg-[#FFF9FB] px-4 py-3 text-[13px] text-[#8C4B64]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#DB2777]" />
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#EC4899] [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#F472B6] [animation-delay:300ms]" />
              <span>Searching live studies & reviewing your profile…</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Starter Chips */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-[#F7DCE7] bg-[#FFFBFD] px-4 py-2.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => void sendQuestion(prompt)}
            className="shrink-0 cursor-pointer rounded-full border border-[#F3D2DF] bg-white px-3 py-1.5 text-[12px] font-medium text-[#6B2741] transition hover:border-[#EAABC3] hover:bg-[#FCE7F3]/70 hover:text-[#9D174D] disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {error && (
        <p className="border-t border-[#F5B8C8] bg-[#FFF1F2] px-4 py-2 text-[12.5px] font-medium text-[#BE123C]">
          {error}
        </p>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-[#F3D2DF] bg-white p-3"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Zenvyra AI about PCOS, diet, cycle, sleep…"
          className="h-11 flex-1 rounded-2xl border border-[#F2CFD9] bg-[#FFF9FB] px-4 text-[14px] text-[#3B0A1F] placeholder:text-[#BA869B] outline-none transition focus-visible:border-[#DB2777] focus-visible:bg-white focus-visible:ring-4 focus-visible:ring-[#F9A8D4]/35"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#E11D74] to-[#DB2777] px-5 text-[13.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(219,39,119,0.75)] outline-none transition hover:from-[#BE185D] hover:to-[#BE185D] focus-visible:ring-2 focus-visible:ring-[#DB2777] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m22 2-7 20-4-9-9-4Z" />
            <path d="M22 2 11 13" />
          </svg>
        </button>
      </form>
    </div>
  );
}
