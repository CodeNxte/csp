"use client";

import { Sparkles, Send } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ChatInputProps {
  input: string;
  setInput: (value: string) => void;
  /** Sends the current input and is expected to clear it. */
  onSend: () => void;
  /** Blocks sending while the mentor is composing a reply. */
  isTyping?: boolean;
}

type PreventableEvent = { preventDefault: () => void };

export default function ChatInput({ input, setInput, onSend, isTyping }: ChatInputProps) {
  const handleSubmit = (e: PreventableEvent) => {
    e.preventDefault();
    if (input.trim() && !isTyping) {
      onSend();
    }
  };

  const canSend = Boolean(input.trim()) && !isTyping;

  return (
    <form className="shrink-0 border-t border-indigo-100/70 bg-white/75 backdrop-blur-md px-4 py-3 sm:px-5" onSubmit={handleSubmit}>
      <div className="flex items-center gap-2.5 rounded-full border border-indigo-100 bg-white/95 pl-4 pr-1.5 py-1.5 shadow-[0_4px_18px_rgba(99,102,241,0.06)] transition-all duration-200 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-indigo-500/20">
        <Sparkles className="h-4 w-4 shrink-0 text-[#8B5CF6]" aria-hidden />

        <input
          className="flex-1 bg-transparent py-1.5 text-xs sm:text-sm leading-5 text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:outline-none focus:ring-0"
          placeholder="Ask Sphere about resumes, skill gaps, aptitude, or interviews…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          aria-label="Message Sphere"
        />

        <button
          type="submit"
          disabled={!canSend}
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200",
            canSend
              ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25 cursor-pointer hover:brightness-105"
              : "bg-indigo-50 text-[#94A3B8] cursor-not-allowed",
          )}
          aria-label="Send message"
        >
          <Send className="h-4 w-4 -ml-0.5" strokeWidth={2.25} />
        </button>
      </div>
    </form>
  );
}
