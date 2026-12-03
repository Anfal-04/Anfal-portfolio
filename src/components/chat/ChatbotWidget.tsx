"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bot,
  Loader2,
  MessageSquare,
  RefreshCcw,
  RotateCcw,
  Send,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import type { ChatbotSourceRef } from "@/types/database";
import type { ChatStreamEvent } from "@/types/ai";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";

interface UiMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  tools?: string[];
  sources?: ChatbotSourceRef[];
}

interface ChatbotWidgetProps {
  enabled: boolean;
  name: string;
  welcomeMessage: string;
  suggestedQuestions: string[];
}

const STORAGE_SESSION_KEY = "nf_chat_session_token";

function generateSessionToken(): string {
  return `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export function ChatbotWidget({
  enabled,
  name,
  welcomeMessage,
  suggestedQuestions,
}: ChatbotWidgetProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [sessionToken, setSessionToken] = useState<string>("");
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [activeTools, setActiveTools] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Listen for Navbar / Hero "Ask AI Assistant" trigger
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("open-portfolio-chatbot", onOpen);
    return () => window.removeEventListener("open-portfolio-chatbot", onOpen);
  }, []);

  // Initialize session token & load conversation history
  useEffect(() => {
    if (!enabled) return;
    let token = "";
    try {
      token = localStorage.getItem(STORAGE_SESSION_KEY) || "";
      if (!token) {
        token = generateSessionToken();
        localStorage.setItem(STORAGE_SESSION_KEY, token);
      }
    } catch {
      token = generateSessionToken();
    }
    setSessionToken(token);

    fetch(`/api/chat?sessionToken=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          setMessages(
            data.messages
              .filter(
                (m: { role: string }) =>
                  m.role === "user" || m.role === "assistant"
              )
              .map(
                (m: {
                  id: string;
                  role: "user" | "assistant";
                  content: string;
                  tools_used?: string[];
                  sources?: ChatbotSourceRef[];
                }) => ({
                  id: m.id,
                  role: m.role,
                  content: m.content,
                  tools: m.tools_used ?? [],
                  sources: m.sources ?? [],
                })
              )
          );
        }
      })
      .catch(() => {
        // Ignore non-critical history prefetch failure
      });
  }, [enabled]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, activeTools, streaming, open]);

  // Hide on admin dashboard routes
  if (!enabled || pathname?.startsWith("/admin")) return null;

  const startNewConversation = () => {
    const nextToken = generateSessionToken();
    try {
      localStorage.setItem(STORAGE_SESSION_KEY, nextToken);
    } catch {
      // Ignore storage error
    }
    setSessionToken(nextToken);
    setMessages([]);
    setActiveTools([]);
    setErrorMsg(null);
    setLastFailedPrompt(null);
  };

  const sendMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || streaming) return;

    setErrorMsg(null);
    setLastFailedPrompt(null);
    setInput("");
    setStreaming(true);
    setActiveTools([]);

    const userMsgId = `u_${Date.now()}`;
    const assistantMsgId = `a_${Date.now() + 1}`;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: trimmed },
      { id: assistantMsgId, role: "assistant", content: "", tools: [], sources: [] },
    ]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionToken: sessionToken || generateSessionToken(),
          message: trimmed,
        }),
      });

      if (!response.ok || !response.body) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || "Assistant request failed.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const block of lines) {
          const dataLine = block
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!dataLine) continue;
          const rawJson = dataLine.slice(6).trim();
          if (!rawJson) continue;

          const event = JSON.parse(rawJson) as ChatStreamEvent;
          if (event.type === "tool" && event.toolName) {
            setActiveTools((prev) =>
              prev.includes(event.toolName!) ? prev : [...prev, event.toolName!]
            );
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      tools: m.tools?.includes(event.toolName!)
                        ? m.tools
                        : [...(m.tools ?? []), event.toolName!],
                    }
                  : m
              )
            );
          } else if (event.type === "token" && event.content) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, content: m.content + event.content }
                  : m
              )
            );
          } else if (event.type === "sources" && event.sources) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, sources: event.sources }
                  : m
              )
            );
          } else if (event.type === "error") {
            throw new Error(event.error || "Streaming error.");
          }
        }
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Connection interrupted. Please retry.";
      setErrorMsg(msg);
      setLastFailedPrompt(trimmed);
      setMessages((prev) =>
        prev.filter((m) => !(m.id === assistantMsgId && !m.content))
      );
    } finally {
      setStreaming(false);
      setActiveTools([]);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      <AnimatePresence>
        {!open && (
          <motion.button
            type="button"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            onClick={() => setOpen(true)}
            aria-label="Open AI Portfolio Assistant"
            className="fixed bottom-5 right-5 z-50 group flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#2563eb] via-blue-500 to-sky-500 p-3.5 sm:px-5 sm:py-3.5 text-white shadow-[0_0_30px_-5px_rgba(37,99,235,0.85)] transition hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <span className="relative flex h-6 w-6 items-center justify-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-300 opacity-40" />
              <Bot className="relative h-5 w-5" />
            </span>
            <span className="hidden sm:inline text-xs font-semibold tracking-wide">
              Ask AI Representative
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Floating Futuristic Chat Interface */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label={name}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 sm:w-[430px] h-[82vh] sm:h-[620px] max-h-[85vh] flex flex-col rounded-3xl border border-purple-500/40 bg-background/95 dark:bg-[#080c19]/95 backdrop-blur-2xl shadow-[0_20px_70px_rgba(0,0,0,0.55)] overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-gradient-to-r from-violet-600/15 via-blue-600/10 to-cyan-500/15 px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-glow">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-bold truncate">
                    {name}
                  </h2>
                  <p className="flex items-center gap-1.5 font-mono text-[10px] text-cyan-600 dark:text-cyan-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    LangGraph RAG · Strictly Grounded
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={startNewConversation}
                  title="New conversation"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close AI Assistant"
                  className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Message Feed */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
            >
              {/* Welcome Bubble */}
              <div className="flex items-start gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-500/15 text-purple-500 mt-0.5">
                  <Bot className="h-4 w-4" />
                </span>
                <div className="rounded-2xl rounded-tl-sm border border-border/80 bg-surface/90 px-3.5 py-2.5 text-xs sm:text-sm max-w-[88%]">
                  <MarkdownRenderer content={welcomeMessage} compact />
                </div>
              </div>

              {/* Suggested Questions (when conversation is fresh) */}
              {messages.length === 0 && suggestedQuestions.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground px-1">
                    Suggested Questions
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedQuestions.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => sendMessage(q)}
                        className="rounded-xl border border-purple-500/30 bg-purple-500/5 px-3 py-1.5 text-left text-xs text-foreground transition hover:border-cyan-400/60 hover:bg-cyan-500/10"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Messages */}
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex items-start gap-2.5 ${
                    m.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {m.role === "assistant" && (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-500/15 text-purple-500 mt-0.5">
                      <Bot className="h-4 w-4" />
                    </span>
                  )}

                  <div
                    className={`max-w-[88%] space-y-2 ${
                      m.role === "user"
                        ? "rounded-2xl rounded-tr-sm bg-gradient-to-r from-violet-600 to-blue-600 px-3.5 py-2.5 text-xs sm:text-sm text-white"
                        : "rounded-2xl rounded-tl-sm border border-border/80 bg-surface/90 px-3.5 py-2.5 text-xs sm:text-sm"
                    }`}
                  >
                    {m.role === "assistant" && m.tools && m.tools.length > 0 && (
                      <div className="flex flex-wrap gap-1 pb-1 border-b border-border/50">
                        {m.tools.map((t) => (
                          <span
                            key={t}
                            className="inline-flex items-center gap-1 rounded-md bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] text-cyan-600 dark:text-cyan-300"
                          >
                            <Wrench className="h-2.5 w-2.5" />
                            {t}()
                          </span>
                        ))}
                      </div>
                    )}

                    {m.role === "user" ? (
                      <p className="leading-relaxed whitespace-pre-wrap">
                        {m.content}
                      </p>
                    ) : m.content ? (
                      <MarkdownRenderer content={m.content} compact />
                    ) : (
                      <div className="flex items-center gap-2 py-1 text-xs text-muted-foreground">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                        <span>
                          {activeTools.length > 0
                            ? `Querying ${activeTools.at(-1)}()...`
                            : "Retrieving verified portfolio context..."}
                        </span>
                      </div>
                    )}

                    {m.role === "assistant" &&
                      m.sources &&
                      m.sources.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1.5 border-t border-border/50">
                          {m.sources.slice(0, 3).map((s, idx) => (
                            <span
                              key={idx}
                              className="rounded bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground truncate max-w-[200px]"
                            >
                              {s.title}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>
                </div>
              ))}

              {/* Error & Retry Box */}
              {errorMsg && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-500 dark:text-red-300 flex items-center justify-between gap-2">
                  <span>{errorMsg}</span>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => sendMessage(lastFailedPrompt)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-1 font-semibold hover:bg-red-500/20"
                    >
                      <RefreshCcw className="h-3 w-3" />
                      Retry
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Input Footer */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-border/80 bg-surface/80 p-3 flex items-center gap-2"
            >
              <div className="relative flex-1">
                <MessageSquare className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={streaming}
                  placeholder="Ask about projects, NLP, PyTorch, hiring..."
                  aria-label="Ask AI Assistant"
                  className="w-full rounded-xl border border-border bg-background/90 pl-9 pr-3 py-2.5 text-xs sm:text-sm outline-none focus:border-purple-500 disabled:opacity-60"
                />
              </div>
              <button
                type="submit"
                disabled={streaming || !input.trim()}
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-glow transition hover:opacity-95 disabled:opacity-50"
              >
                {streaming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
