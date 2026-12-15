"use client";

import { useState, type RefObject } from "react";
import { Bot, Check, CheckCheck, Copy, ThumbsUp } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/cn";

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
  /** Wall-clock time of a message sent in this session (server history omits it). */
  time?: string;
}

export interface ChatMessagesProps {
  messages: ChatMessage[];
  isTyping?: boolean;
  chatEndRef: RefObject<HTMLDivElement | null>;
}

const ASSISTANT_NAME = "Sphere";

export default function ChatMessages({ messages, isTyping, chatEndRef }: ChatMessagesProps) {
  const firstStampedIndex = messages.findIndex((m) => Boolean(m.time));
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [helpfulMap, setHelpfulMap] = useState<Record<number, boolean>>({});

  const copyReply = async (idx: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      toast.success("Copied response");
      window.setTimeout(() => setCopiedIdx((cur) => (cur === idx ? null : cur)), 1500);
    } catch {
      toast.error("Copy failed");
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-3">
      {messages.length > 0 && (
        <div className="flex justify-center pb-1">
          <span className="rounded-full border border-indigo-100 bg-white/90 px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] shadow-2xs">
            {firstStampedIndex > 0 ? "Earlier" : "Today"}
          </span>
        </div>
      )}

      {messages.map((msg, i) => {
        const isUser = msg.role === "user";
        const showTodayPill = i === firstStampedIndex && firstStampedIndex > 0;
        const isHelpful = Boolean(helpfulMap[i]);

        return (
          <div key={i}>
            {showTodayPill && (
              <div className="flex justify-center py-2">
                <span className="rounded-full border border-indigo-100 bg-white/90 px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B] shadow-2xs">
                  Today
                </span>
              </div>
            )}

            <div className={cn("flex items-start gap-2.5", isUser && "flex-row-reverse")}>
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] flex items-center justify-center shrink-0 shadow-sm ring-2 ring-white">
                  <Bot className="w-4 h-4 text-white" aria-hidden />
                </div>
              )}

              <div
                className={cn(
                  "max-w-[85%] sm:max-w-[78%] px-4 py-3 text-xs sm:text-sm transition-all",
                  isUser
                    ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#8B5CF6] text-white rounded-2xl rounded-tr-xs shadow-md shadow-indigo-500/20"
                    : "bg-white/95 backdrop-blur-sm border border-indigo-100/80 text-[#0F172A] rounded-2xl rounded-tl-xs shadow-[0_4px_18px_rgba(99,102,241,0.06)]",
                )}
              >
                {!isUser && (
                  <p className="text-[10px] font-extrabold text-[#6D28D9] uppercase tracking-wider mb-1">
                    {ASSISTANT_NAME}
                  </p>
                )}
                <p className="leading-relaxed whitespace-pre-line break-words">{msg.content}</p>

                <div
                  className={cn(
                    "mt-1.5 flex items-center gap-2 text-[10px] leading-none",
                    isUser ? "justify-end text-white/80" : "justify-between text-[#64748B]",
                  )}
                >
                  {!isUser ? (
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => void copyReply(i, msg.content)}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold text-[#64748B] hover:bg-indigo-50 hover:text-[#2563EB] transition-colors cursor-pointer"
                        title="Copy response"
                      >
                        {copiedIdx === i ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedIdx === i ? "Copied" : "Copy"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setHelpfulMap((prev) => ({ ...prev, [i]: !prev[i] }))}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer",
                          isHelpful
                            ? "bg-indigo-50 text-[#4F46E5]"
                            : "text-[#64748B] hover:bg-indigo-50 hover:text-[#4F46E5]",
                        )}
                        title="Mark helpful"
                      >
                        <ThumbsUp className="h-3 w-3" />
                        <span>{isHelpful ? "Helpful" : ""}</span>
                      </button>
                    </div>
                  ) : null}

                  {(msg.time || isUser) && (
                    <span className="inline-flex items-center gap-1 ml-auto">
                      {msg.time && <span>{msg.time}</span>}
                      {isUser && <CheckCheck className="w-3.5 h-3.5" aria-label="Sent" />}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {isTyping && (
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] flex items-center justify-center shrink-0 shadow-sm ring-2 ring-white">
            <Bot className="w-4 h-4 text-white" aria-hidden />
          </div>
          <div className="bg-white/95 border border-indigo-100/80 rounded-2xl rounded-tl-xs px-4 py-3.5 shadow-[0_4px_18px_rgba(99,102,241,0.06)]">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 bg-[#6366F1] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-2 h-2 bg-[#8B5CF6] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-2 h-2 bg-[#D946EF] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        </div>
      )}

      <div ref={chatEndRef} />
    </div>
  );
}
