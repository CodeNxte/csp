"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, X, Send, FileText, Target, Lightbulb, TrendingUp, Maximize2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { useUIStore } from "@/stores/ui-store";
import mentorService, { type MentorTurn } from "@/services/mentor.service";

const quickActions = [
  { icon: FileText, label: "Review my resume" },
  { icon: Target, label: "Interview tips for SDE" },
  { icon: Lightbulb, label: "Skill recommendations" },
  { icon: TrendingUp, label: "Career roadmap" },
];

const welcomeMessage: MentorTurn = {
  role: "ai",
  content:
    "Hi! I'm Sphere, your personal AI career mentor. I can help you with:\n\n• Resume reviews & ATS optimization\n• Interview preparation & mock questions\n• Personalized skill recommendations\n• Career roadmaps & salary insights\n\nWhat would you like to work on today?",
};

/** Deterministic offline fallback so the widget never stalls when the API is down. */
function generateResponse(userMsg: string): string {
  const lower = userMsg.toLowerCase();

  if (lower.includes("resume") || lower.includes("cv")) {
    return "Great, let's work on your resume! Here's what I recommend:\n\n1. **ATS Optimization** - Use industry-standard keywords from job descriptions\n2. **Quantify achievements** - Use metrics like 'Increased X by Y%'\n3. **Clean formatting** - Keep it to 1 page with clear section headers\n4. **Action verbs** - Start bullets with strong verbs like 'Led', 'Developed', 'Optimized'\n\nWant me to review specific sections of your resume?";
  }
  if (lower.includes("interview") || lower.includes("mock")) {
    return "I'll help you prepare for interviews! Here's my approach:\n\n1. **Common questions** tailored to your target role\n2. **STAR method** coaching for behavioral questions\n3. **Technical concepts** review and practice\n4. **Real-time feedback** on your responses\n\nWhat role are you interviewing for? I'll generate specific questions.";
  }
  if (lower.includes("skill") || lower.includes("learn")) {
    return "Let's build your skill roadmap! Based on current market trends:\n\n• **Core skills** - Strengthen fundamentals in your domain\n• **Emerging tech** - AI/ML, Cloud, System Design are hot\n• **Soft skills** - Communication, Leadership, Problem-solving\n• **Tools** - Version control, CI/CD, Agile methodologies\n\nTell me your target role and I'll create a personalized learning path.";
  }
  if (lower.includes("career") || lower.includes("roadmap") || lower.includes("path")) {
    return "Let's map out your career journey! Here's a structured approach:\n\n1. **Short-term (0-6 months)** - Master core skills & build projects\n2. **Mid-term (6-18 months)** - Specialize & earn certifications\n3. **Long-term (18+ months)** - Leadership & mentorship roles\n\nWhat's your current role and where do you want to be in 2 years?";
  }
  if (lower.includes("salary") || lower.includes("negotiat")) {
    return "Salary negotiation tips that work:\n\n1. **Research** - Know the market range for your role & location\n2. **Timing** - Never discuss salary until you have an offer\n3. **Value proposition** - Lead with what you bring, not what you want\n4. **Total comp** - Consider equity, bonuses, benefits, not just base\n\nWant me to help you prepare for a specific negotiation?";
  }
  return "That's a great question! Here are a few ways I can help:\n\n• **Resume review** - Get ATS-optimized feedback\n• **Interview prep** - Practice with role-specific questions\n• **Career advice** - Discuss growth strategies\n• **Skill building** - Get personalized learning recommendations\n\nWhich area would you like to dive into?";
}

export function AIMentorWidget() {
  const router = useRouter();
  const open = useUIStore((s) => s.aiMentorOpen);
  const setOpen = useUIStore((s) => s.setAiMentorOpen);
  const [messages, setMessages] = useState<MentorTurn[]>([welcomeMessage]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (panelRef.current && !panelRef.current.contains(e.target as Node) && !target?.closest?.("#ai-mentor-toggle")) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open, setOpen]);

  const send = async (text: string) => {
    const content = (typeof text === "string" ? text : input).trim();
    if (!content || isTyping) return;

    const nextMessages: MentorTurn[] = [...messages, { role: "user", content }];
    setMessages(nextMessages);
    setInput("");
    setIsTyping(true);

    // Server-held context (welcome message excluded).
    const context = nextMessages
      .filter((m) => m !== welcomeMessage && (m.role === "user" || m.role === "ai"))
      .slice(-11, -1)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const data = await mentorService.sendMessage(content, context);
      setMessages((prev) => [...prev, { role: "ai", content: data?.reply || generateResponse(content) }]);
    } catch {
      // Backend unreachable: explicit offline fallback, never a stall.
      setMessages((prev) => [...prev, { role: "ai", content: generateResponse(content) }]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      className="slide-up fixed bottom-20 right-4 z-50 flex h-[520px] max-h-[calc(100dvh-6rem)] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[20px] border border-[#DDD0FF] bg-white/95 backdrop-blur-md shadow-[0_16px_40px_rgba(109,40,217,0.16)] lg:bottom-4 lg:max-h-[calc(100dvh-2rem)]"
      role="dialog"
      aria-label="Sphere AI Mentor Chat"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-[#DDD0FF] bg-gradient-to-r from-[#EFF6FF] via-white to-[#F5F0FF] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-[linear-gradient(105deg,#8B5CF6_0%,#D946EF_100%)] text-white shadow-xs">
            <Bot className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#11183F]">Sphere AI Mentor</h3>
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#16A34A]" />
              <span className="text-[10px] font-semibold text-[#64748B]">Online • 24/7 AI Co-Pilot</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              router.push("/mentor");
            }}
            className="rounded-[8px] p-1.5 text-[#64748B] transition hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer"
            aria-label="Open AI Mentor full page"
            title="Open full page"
          >
            <Maximize2 className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-[8px] p-1.5 text-[#64748B] transition hover:bg-[#EEF2FF] hover:text-[#11183F] cursor-pointer"
            aria-label="Close AI Mentor"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex items-start gap-2", msg.role === "user" && "flex-row-reverse")}>
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border",
                msg.role === "ai"
                  ? "bg-[#F5F0FF] border-[#DDD0FF] text-[#6D28D9]"
                  : "bg-[#EFF6FF] border-[#C7D9FF] text-[#2563EB]",
              )}
            >
              <Bot className="h-4 w-4" aria-hidden />
            </div>
            <div
              className={cn(
                "max-w-[80%] whitespace-pre-line break-words rounded-[14px] px-3.5 py-2.5 text-xs leading-relaxed",
                msg.role === "user"
                  ? "rounded-tr-xs bg-[#2563EB] text-white shadow-xs"
                  : "rounded-tl-xs border border-[#DDD0FF] bg-[#F5F0FF] text-[#1E293B]",
              )}
            >
              <p>{msg.content}</p>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex items-start gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border bg-[#F5F0FF] border-[#DDD0FF] text-[#6D28D9]">
              <Bot className="h-4 w-4" aria-hidden />
            </div>
            <div className="rounded-[14px] rounded-tl-xs border border-[#DDD0FF] bg-[#F5F0FF] px-4 py-3">
              <div className="flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8B5CF6]" style={{ animationDelay: "0ms" }} />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8B5CF6]" style={{ animationDelay: "150ms" }} />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#8B5CF6]" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Action Chips */}
      {messages.length <= 2 && (
        <div className="shrink-0 px-4 pb-2">
          <div className="flex flex-wrap gap-1.5">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => void send(action.label)}
                  className="flex items-center gap-1.5 rounded-[10px] border border-[#DDD0FF] bg-[#F5F0FF] px-2.5 py-1.5 text-[11px] font-semibold text-[#6D28D9] transition-all hover:border-[#8B5CF6] hover:bg-[#F3EFFF] cursor-pointer"
                >
                  <Icon className="h-3 w-3 text-[#8B5CF6]" aria-hidden />
                  {action.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Input bar */}
      <div className="shrink-0 border-t border-[#E2E8F0] px-3.5 py-3 bg-white">
        <div className="flex items-center gap-2 rounded-[12px] border border-[#E2E8F0] bg-[#FAFBFF] p-1.5 transition-all duration-200 focus-within:border-[#2563EB] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563EB]/20">
          <input
            className="flex-1 bg-transparent px-3 py-1.5 text-xs text-[#1E293B] placeholder:text-[#94A3B8] outline-none"
            placeholder="Ask me anything about your career..."
            aria-label="Message the AI mentor"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) void send(input);
            }}
          />
          <button
            type="button"
            onClick={() => void send(input)}
            disabled={!input.trim() || isTyping}
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] transition-all duration-200 cursor-pointer",
              input.trim() && !isTyping
                ? "bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] text-white shadow-xs"
                : "cursor-not-allowed bg-[#EEF2FF] text-[#94A3B8]",
            )}
            aria-label="Send message"
          >
            <Send className="h-4 w-4" strokeWidth={2} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

export default AIMentorWidget;
