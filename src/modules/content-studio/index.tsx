"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  FileText,
  Mail,
  Sparkles,
  MessageSquare,
  Send,
  Globe,
  Copy,
  Check,
  Download,
  Volume2,
  History,
  RotateCcw,
  Trash2,
  ExternalLink,
  X,
  Cpu,
  Layers,
  PenTool,
  Wand2,
} from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/cn";
import { geminiTtsPlayer } from "@/lib/gemini-live/gemini-tts-player";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { PageWrapper } from "@/components/layout/PageWrapper";
import contentStudioService, {
  type ContentHistoryRecord,
} from "@/services/contentStudio.service";

/** Content Preset Definitions */
export type ContentPresetId =
  | "resume_bullets"
  | "cover_letter"
  | "skill_summary"
  | "interview_answers"
  | "cold_email"
  | "linkedin_post";

export interface ContentPreset {
  id: ContentPresetId;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  defaultPrompt: string;
  placeholder: string;
  sampleRole: string;
  sampleCompany: string;
}

export type ModelId = "gemini" | "claude" | "gpt";
export type ToneId = "professional" | "executive" | "bold" | "friendly";
export type LengthId = "concise" | "standard" | "comprehensive";

const PRESETS: ContentPreset[] = [
  {
    id: "resume_bullets",
    label: "Resume Bullet Points",
    desc: "Google X-Y-Z formula with metrics & action verbs",
    icon: FileText,
    defaultPrompt:
      "Led the migration of 12 monolithic microservices to Kubernetes on AWS. Reduced API response latency by 45%, eliminated single points of failure, and maintained 99.99% uptime for 300K+ daily active users.",
    placeholder:
      "Paste your project, achievements, technologies used, and key business metrics achieved...",
    sampleRole: "Senior Full-Stack Engineer",
    sampleCompany: "CloudScale Systems",
  },
  {
    id: "cover_letter",
    label: "Technical Cover Letter",
    desc: "Tailored executive application with proven impact",
    icon: Mail,
    defaultPrompt:
      "Applying for Senior Backend Engineer. Key background: 6+ years in Go & distributed systems, built financial transaction processing pipeline handling $20M+ daily. Passionate about developer tooling and open source infrastructure.",
    placeholder:
      "Paste job description highlights, company mission, and your key technical achievements...",
    sampleRole: "Principal Distributed Systems Engineer",
    sampleCompany: "Stripe",
  },
  {
    id: "skill_summary",
    label: "Skill Summary & Bio",
    desc: "Executive bio and technical competency breakdown",
    icon: Sparkles,
    defaultPrompt:
      "Specialized in Next.js, TypeScript, cloud-native architecture, and AI application engineering. 7 years experience leading cross-functional engineering teams.",
    placeholder:
      "List your primary technical competencies, years of experience, and career trajectory...",
    sampleRole: "Lead Full-Stack Architect",
    sampleCompany: "InnovateTech",
  },
  {
    id: "interview_answers",
    label: "Interview Prep Answers",
    desc: "STAR-structured responses for complex questions",
    icon: MessageSquare,
    defaultPrompt:
      "Question: Describe a time you resolved a major production database bottleneck during a high-stakes customer event.",
    placeholder:
      "Paste the technical or behavioral interview question you want to prepare for...",
    sampleRole: "Staff Infrastructure Engineer",
    sampleCompany: "Datadog",
  },
  {
    id: "cold_email",
    label: "Cold Outreach Email",
    desc: "High-conversion networking and recruiter outreach",
    icon: Send,
    defaultPrompt:
      "Reaching out to Head of Engineering regarding upcoming platform engineer openings. Admire their recent migration to edge computing.",
    placeholder:
      "Describe the person or company you're reaching out to and why you want to connect...",
    sampleRole: "Engineering Manager",
    sampleCompany: "Vercel",
  },
  {
    id: "linkedin_post",
    label: "LinkedIn Thought Leadership",
    desc: "Viral engagement post with clear takeaways",
    icon: Globe,
    defaultPrompt:
      "Key insight: Why junior engineers should focus on deep debugging skills and telemetry before chasing every new JS framework.",
    placeholder:
      "Share your engineering lesson, industry observation, or technical breakthrough...",
    sampleRole: "Tech Lead & Mentor",
    sampleCompany: "Engineering Community",
  },
];

const MODELS: Array<{ id: ModelId; name: string; badge: string; provider: string }> = [
  { id: "gemini", name: "Gemini 3.5 Flash Lite", badge: "Default", provider: "Google" },
  { id: "claude", name: "Claude Sonnet 5", badge: "Reasoning", provider: "Anthropic" },
  { id: "gpt", name: "GPT-5.4 Nano", badge: "Fastest", provider: "OpenAI" },
];

const TONES: Array<{ id: ToneId; label: string; desc: string }> = [
  { id: "professional", label: "Professional", desc: "Balanced & Authoritative" },
  { id: "executive", label: "Executive Leader", desc: "Strategic & High-Impact" },
  { id: "bold", label: "Bold & Direct", desc: "Confident & Action-Oriented" },
  { id: "friendly", label: "Collaborative", desc: "Warm & Empathetic" },
];

const LENGTHS: Array<{ id: LengthId; label: string }> = [
  { id: "concise", label: "Concise (~150w)" },
  { id: "standard", label: "Standard (~300w)" },
  { id: "comprehensive", label: "Comprehensive (~500w)" },
];

/** Animated sound wave bars for active audio playing indicator */
function SoundWaveIcon({ active = false, className = "w-3.5 h-3.5" }: { active?: boolean; className?: string }) {
  if (!active) {
    return <Volume2 className={className} />;
  }
  return (
    <span className="flex items-center gap-0.5 h-3.5 px-0.5 text-current" aria-label="Audio playing">
      <span className="w-0.5 h-2 bg-current rounded-full animate-bounce [animation-delay:-0.3s]" />
      <span className="w-0.5 h-3.5 bg-current rounded-full animate-bounce [animation-delay:-0.15s]" />
      <span className="w-0.5 h-2.5 bg-current rounded-full animate-bounce" />
    </span>
  );
}

export default function ContentStudio({ embedded = false }: { embedded?: boolean } = {}) {
  const [selectedPresetId, setSelectedPresetId] = useState<ContentPresetId>("resume_bullets");
  const [selectedModel, setSelectedModel] = useState<ModelId>("gemini");
  const [selectedTone, setSelectedTone] = useState<ToneId>("professional");
  const [selectedLength, setSelectedLength] = useState<LengthId>("standard");

  const [targetRole, setTargetRole] = useState("Senior Full-Stack Engineer");
  const [companyName, setCompanyName] = useState("TechCorp");
  const [promptText, setPromptText] = useState("");

  const [output, setOutput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<"formatted" | "raw">("formatted");
  const [copied, setCopied] = useState(false);

  // History State
  const [historyItems, setHistoryItems] = useState<ContentHistoryRecord[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Audio Playback — unified Gemini TTS read-aloud with the user's saved voice.
  const { activeVoice } = useVoiceSettings();
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  useEffect(() => {
    geminiTtsPlayer.setVoice(activeVoice);
  }, [activeVoice]);
  useEffect(() => () => geminiTtsPlayer.stop(), []);

  const toggleReadAloud = () => {
    if (isAudioPlaying) {
      geminiTtsPlayer.stop();
      setIsAudioPlaying(false);
      return;
    }
    if (!output) return;
    setIsAudioPlaying(true);
    void geminiTtsPlayer.speak(output).then(() => setIsAudioPlaying(false));
  };

  const activePreset = useMemo(() => {
    return PRESETS.find((p) => p.id === selectedPresetId) || PRESETS[0];
  }, [selectedPresetId]);

  // Load user's saved generation history on mount
  useEffect(() => {
    let cancelled = false;
    void contentStudioService
      .getHistory()
      .then((items) => {
        if (!cancelled && Array.isArray(items)) {
          setHistoryItems(items);
          setHistoryLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setHistoryLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Switch preset helper
  const handleSelectPreset = (preset: ContentPreset) => {
    setSelectedPresetId(preset.id);
    if (!targetRole || targetRole === "Senior Full-Stack Engineer") {
      setTargetRole(preset.sampleRole);
    }
    if (!companyName || companyName === "TechCorp") {
      setCompanyName(preset.sampleCompany);
    }
  };

  // Prefill sample prompt
  const handleFillSample = () => {
    setPromptText(activePreset.defaultPrompt);
    setTargetRole(activePreset.sampleRole);
    setCompanyName(activePreset.sampleCompany);
    toast.success("Loaded sample prompt context ✨");
  };

  // Reset form
  const handleReset = () => {
    setPromptText("");
    setOutput("");
    toast.success("Cleared workspace draft");
  };

  // Generate Action
  const handleGenerate = async () => {
    try {
      setIsGenerating(true);
      const res = await contentStudioService.generate({
        contentType: selectedPresetId,
        prompt: promptText,
        model: selectedModel,
        tone: selectedTone,
        targetRole,
        companyName,
        length: selectedLength,
      });

      if (res?.output) {
        setOutput(res.output);
        toast.success("Content generated successfully! 🚀");
        // Prepend to local history
        setHistoryItems((prev) => [res, ...prev]);
      } else {
        toast.error("Generation failed. Please try again.");
      }
    } catch (err) {
      console.error("[ContentStudio] Generation error:", err);
      toast.error("Could not complete generation. Please check your connection.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Copy to Clipboard
  const copyText = async (text: string): Promise<boolean> => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Legacy fallback for insecure contexts / permission denials
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        return ok;
      } catch {
        return false;
      }
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    const ok = await copyText(output);
    if (ok) {
      setCopied(true);
      toast.success("Copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Could not copy - please select and copy manually.");
    }
  };

  // Export File (.md or .txt)
  const handleExport = (format: "md" | "txt") => {
    if (!output) return;
    const blob = new Blob([output], { type: format === "md" ? "text/markdown" : "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const dateStr = new Date().toISOString().slice(0, 10);
    link.download = `CareerSphereAI_${selectedPresetId}_${dateStr}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported as .${format} file!`);
  };

  // Reload history item into workspace
  const handleReloadHistory = (item: ContentHistoryRecord) => {
    if (item.type && PRESETS.some((p) => p.id === item.type)) {
      setSelectedPresetId(item.type as ContentPresetId);
    }
    if (item.input?.model && ["gemini", "claude", "gpt"].includes(item.input.model)) {
      setSelectedModel(item.input.model as ModelId);
    }
    if (item.input?.tone && ["professional", "executive", "bold", "friendly"].includes(item.input.tone)) {
      setSelectedTone(item.input.tone as ToneId);
    }
    if (item.input?.prompt) {
      setPromptText(item.input.prompt);
    }
    if (item.input?.targetRole) {
      setTargetRole(item.input.targetRole);
    }
    if (item.input?.companyName) {
      setCompanyName(item.input.companyName);
    }
    if (item.output) {
      setOutput(item.output);
    }
    setIsHistoryOpen(false);
    toast.success("Reloaded item into studio workspace! 📝");
  };

  // Delete history item
  const handleDeleteHistory = async (id: number) => {
    try {
      await contentStudioService.deleteHistoryItem(id);
      setHistoryItems((prev) => prev.filter((h) => h.id !== id));
      toast.success("Removed from history");
    } catch {
      toast.error("Could not delete item");
    }
  };

  // Clear all history
  const handleClearAllHistory = async () => {
    if (!confirm("Are you sure you want to clear your saved generation history?")) return;
    try {
      await contentStudioService.deleteHistoryItem();
      setHistoryItems([]);
      toast.success("History cleared");
    } catch {
      toast.error("Could not clear history");
    }
  };

  // Text metrics
  const wordCount = useMemo(() => {
    return output ? output.split(/\s+/).filter(Boolean).length : 0;
  }, [output]);

  const charCount = output.length;
  const readingTimeSec = Math.ceil((wordCount / 200) * 60);

  const actionButtons = (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide border border-indigo-100 bg-indigo-50/85 text-indigo-700">
        <Sparkles className="w-3.5 h-3.5 text-[#6366F1]" /> Multi-Model Intelligence
      </span>
      <button
        type="button"
        onClick={() => setIsHistoryOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-indigo-100 px-4 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50/70 shadow-xs transition-all cursor-pointer"
      >
        <History className="w-3.5 h-3.5" />
        <span>History</span>
        {historyItems.length > 0 && (
          <span className="rounded-full bg-indigo-100/90 px-2 py-0.2 text-[10px] font-bold text-indigo-700">
            {historyItems.length}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={handleReset}
        className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-indigo-100 px-4 py-1.5 text-xs font-semibold text-[#475569] hover:text-indigo-700 hover:bg-indigo-50/70 shadow-xs transition-all cursor-pointer"
        title="Reset workspace"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">New Draft</span>
      </button>
    </div>
  );

  const studioBody = (
    <>
      <div className="w-full space-y-6">
        {embedded && <div className="flex justify-end">{actionButtons}</div>}
        {/* Main Studio Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
          {/* LEFT COLUMN: Configuration Panel */}
          <div className="lg:col-span-5 rounded-[20px] bg-white/95 backdrop-blur-md border border-indigo-100/80 p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col justify-between space-y-5">
            {/* Section 1: Content Type Presets */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#4F46E5]" />
                  1. Select Content Preset
                </label>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
                  {PRESETS.length} Types
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PRESETS.map((preset) => {
                  const Icon = preset.icon;
                  const isSelected = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={cn(
                        "flex items-center gap-2.5 p-3 rounded-2xl text-left transition-all text-xs cursor-pointer border",
                        isSelected
                          ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm font-semibold border-transparent"
                          : "bg-white/85 border-indigo-100/80 text-[#475569] hover:border-indigo-200 hover:bg-indigo-50/40"
                      )}
                    >
                      <Icon className={cn("w-4 h-4 shrink-0", isSelected ? "text-white" : "text-[#4F46E5]")} />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#64748B] italic pl-1">{activePreset.desc}</p>
            </div>

            {/* Section 2: AI Model Selector */}
            <div className="space-y-3 pt-4 border-t border-indigo-100/70">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-[#4F46E5]" />
                2. Select AI Engine
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {MODELS.map((m) => {
                  const isSelected = selectedModel === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedModel(m.id)}
                      className={cn(
                        "flex flex-col items-center justify-center p-2.5 rounded-2xl text-center transition-all border cursor-pointer",
                        isSelected
                          ? "bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white border-transparent shadow-sm font-semibold"
                          : "bg-white/85 border-indigo-100/80 text-[#475569] hover:border-indigo-200 hover:bg-indigo-50/40"
                      )}
                    >
                      <span className="text-xs font-bold leading-tight">{m.name.split(" ")[0]}</span>
                      <span
                        className={cn(
                          "text-[10px] mt-0.5 rounded-full px-2 py-0.2",
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-indigo-50 text-indigo-600"
                        )}
                      >
                        {m.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 3: Tone & Length */}
            <div className="space-y-3 pt-4 border-t border-indigo-100/70">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A] flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-[#4F46E5]" />
                3. Voice &amp; Tone
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TONES.map((t) => {
                  const isSelected = selectedTone === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTone(t.id)}
                      className={cn(
                        "px-3.5 py-2.5 rounded-2xl text-xs font-medium text-left transition-all border cursor-pointer",
                        isSelected
                          ? "bg-indigo-50/90 text-indigo-700 border-indigo-400 shadow-xs font-semibold"
                          : "bg-white/85 border-indigo-100/80 text-[#475569] hover:border-indigo-200 hover:bg-indigo-50/35"
                      )}
                    >
                      <div className="font-bold text-[#0F172A]">{t.label}</div>
                      <div className={cn("text-[10px]", isSelected ? "text-indigo-600" : "text-[#64748B]")}>
                        {t.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Length Selector Pills */}
              <div className="flex items-center gap-1.5 pt-1 rounded-full bg-indigo-50/75 border border-indigo-100 p-1">
                {LENGTHS.map((len) => {
                  const isSelected = selectedLength === len.id;
                  return (
                    <button
                      key={len.id}
                      type="button"
                      onClick={() => setSelectedLength(len.id)}
                      className={cn(
                        "flex-1 py-1.5 px-2.5 rounded-full text-[11px] font-semibold text-center transition-all cursor-pointer",
                        isSelected
                          ? "bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-xs"
                          : "text-[#475569] hover:text-indigo-700"
                      )}
                    >
                      {len.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 4: Context & Prompt Fields */}
            <div className="space-y-3 pt-4 border-t border-indigo-100/70">
              <div className="flex items-center justify-between">
                <label className="text-xs font-extrabold uppercase tracking-wider text-[#0F172A]">
                  4. Context &amp; Instructions
                </label>
                <button
                  type="button"
                  onClick={handleFillSample}
                  className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Sparkles className="w-3 h-3" />
                  Fill Sample
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-[#475569]">Target Role</span>
                  <input
                    type="text"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer"
                    className="w-full rounded-xl bg-white/90 border border-indigo-100 px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-none transition-all shadow-2xs"
                  />
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-[#475569]">Company / Audience</span>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Google / TechCorp"
                    className="w-full rounded-xl bg-white/90 border border-indigo-100 px-3.5 py-2 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-none transition-all shadow-2xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-semibold text-[#475569]">Prompt / Key Points</span>
                <textarea
                  value={promptText}
                  onChange={(e) => setPromptText(e.target.value)}
                  placeholder={activePreset.placeholder}
                  rows={5}
                  className="w-full rounded-xl bg-white/90 border border-indigo-100 p-3.5 text-xs sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-none transition-all resize-y font-sans shadow-2xs"
                />
              </div>
            </div>

            {/* Primary Generate Button */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating}
              className={cn(
                "w-full h-11 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] hover:opacity-95 text-white font-semibold text-sm shadow-md shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer",
                isGenerating && "opacity-80 cursor-wait"
              )}
            >
              {isGenerating ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Generating with {activePreset.label}...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Generate {activePreset.label}</span>
                </>
              )}
            </button>
          </div>

          {/* RIGHT COLUMN: Output Workspace */}
          <div className="lg:col-span-7 rounded-[20px] bg-white/95 backdrop-blur-md border border-indigo-100/80 p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] flex flex-col min-h-[560px]">
            {/* Workspace Header Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-100/70">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold text-[#0F172A]">Output Workspace</h2>
                <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] font-semibold text-indigo-600">
                  {activePreset.label}
                </span>
                <span className="rounded-full bg-blue-50 px-3 py-0.5 text-[11px] font-semibold text-[#2563EB]">
                  {MODELS.find((m) => m.id === selectedModel)?.name}
                </span>
              </div>

              {/* Instant Action Toolbar */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {output && (
                  <>
                    {/* View Mode Toggle */}
                    <div className="inline-flex rounded-full bg-indigo-50/75 border border-indigo-100 p-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setViewMode("formatted")}
                        className={cn(
                          "px-3 py-1 rounded-full font-semibold transition-all cursor-pointer",
                          viewMode === "formatted"
                            ? "bg-gradient-to-r from-[#2563EB] to-[#6366F1] text-white shadow-xs"
                            : "text-[#475569] hover:text-indigo-700"
                        )}
                      >
                        Formatted
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("raw")}
                        className={cn(
                          "px-3 py-1 rounded-full font-semibold transition-all cursor-pointer",
                          viewMode === "raw"
                            ? "bg-gradient-to-r from-[#2563EB] to-[#6366F1] text-white shadow-xs"
                            : "text-[#475569] hover:text-indigo-700"
                        )}
                      >
                        Raw Edit
                      </button>
                    </div>

                    {/* Copy Button */}
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/90 border border-indigo-100 text-indigo-700 hover:bg-indigo-50/70 shadow-2xs transition-all cursor-pointer"
                      title="Copy to clipboard"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? "Copied!" : "Copy"}</span>
                    </button>

                    {/* Text-to-Speech (TTS) Button */}
                    <button
                      type="button"
                      onClick={toggleReadAloud}
                      className={cn(
                        "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border shadow-xs transition-all cursor-pointer",
                        isAudioPlaying
                          ? "bg-gradient-to-r from-[#2563EB] to-[#6366F1] text-white border-transparent"
                          : "bg-indigo-50 border-indigo-100 text-indigo-600 hover:bg-indigo-100"
                      )}
                      title={isAudioPlaying ? "Stop listening" : "Listen to generated copy out loud"}
                    >
                      <SoundWaveIcon active={isAudioPlaying} className="w-3.5 h-3.5" />
                      <span>{isAudioPlaying ? "Playing..." : "Listen"}</span>
                    </button>

                    {/* Export Dropdown / Button */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleExport("md")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/90 border border-indigo-100 text-indigo-700 hover:bg-indigo-50/70 shadow-2xs transition-all cursor-pointer"
                        title="Export as Markdown"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>.MD</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport("txt")}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/90 border border-indigo-100 text-indigo-700 hover:bg-indigo-50/70 shadow-2xs transition-all cursor-pointer"
                        title="Export as Plain Text"
                      >
                        <span>.TXT</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Canvas Area */}
            <div className="flex-1 flex flex-col justify-between pt-4">
              {output ? (
                <div className="space-y-4 flex-1 flex flex-col">
                  {viewMode === "formatted" ? (
                    <div className="rounded-2xl bg-indigo-50/35 border border-indigo-100/80 p-5 font-sans text-xs sm:text-sm leading-relaxed text-[#0F172A] whitespace-pre-wrap flex-1 shadow-2xs select-text">
                      {output}
                    </div>
                  ) : (
                    <textarea
                      value={output}
                      onChange={(e) => setOutput(e.target.value)}
                      rows={18}
                      className="w-full rounded-2xl bg-white/90 border border-indigo-100 p-4 text-xs sm:text-sm text-[#0F172A] font-mono leading-relaxed focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-none transition-all flex-1 resize-y"
                    />
                  )}

                  {/* Footer Metrics */}
                  <div className="pt-3 border-t border-indigo-100/70 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
                    <div className="flex items-center gap-3">
                      <span>
                        Words: <strong className="text-[#0F172A] font-bold">{wordCount}</strong>
                      </span>
                      <span>&bull;</span>
                      <span>
                        Characters: <strong className="text-[#0F172A] font-bold">{charCount}</strong>
                      </span>
                      <span>&bull;</span>
                      <span>
                        Reading Time: <strong className="text-[#0F172A] font-bold">~{readingTimeSec}s</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-100/80 px-3 py-0.5 rounded-full">
                        ✓ Ready for Production
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Editorial Frosted Empty State */
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-indigo-200 rounded-2xl bg-indigo-50/40">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white flex items-center justify-center mb-4 shadow-md shadow-indigo-500/25">
                    <Wand2 className="w-7 h-7" />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A] mb-1">
                    Ready to Generate Career Content
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] max-w-md leading-relaxed mb-6">
                    Select a preset on the left, optionally customize your prompt context, and click{" "}
                    <strong className="text-[#0F172A]">Generate</strong> to produce ATS-optimized, high-conversion copy.
                  </p>

                  {/* Quick Presets Prompt Chips */}
                  <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectPreset(PRESETS[0]);
                        handleFillSample();
                      }}
                      className="px-4 py-1.5 rounded-full text-xs font-semibold bg-white/95 border border-indigo-100 text-indigo-700 hover:bg-indigo-50 shadow-2xs transition-all cursor-pointer"
                    >
                      Try Resume Bullets →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectPreset(PRESETS[1]);
                        handleFillSample();
                      }}
                      className="px-4 py-1.5 rounded-full text-xs font-semibold bg-white/95 border border-indigo-100 text-indigo-700 hover:bg-indigo-50 shadow-2xs transition-all cursor-pointer"
                    >
                      Try Technical Cover Letter →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectPreset(PRESETS[4]);
                        handleFillSample();
                      }}
                      className="px-4 py-1.5 rounded-full text-xs font-semibold bg-white/95 border border-indigo-100 text-indigo-700 hover:bg-indigo-50 shadow-2xs transition-all cursor-pointer"
                    >
                      Try Cold Outreach Email →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SAVED HISTORY SLIDE-OVER DRAWER / MODAL */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-xs transition-opacity fade-in">
          <div className="w-full max-w-md bg-white/95 backdrop-blur-md h-full shadow-2xl border-l border-indigo-100 flex flex-col animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="flex items-center justify-between p-5 border-b border-indigo-100/70 bg-white/90">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#2563EB] to-[#A855F7] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <History className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#0F172A]">Saved Generation History</h3>
                  <p className="text-[11px] text-[#64748B]">Scoped to your active profile</p>
                </div>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-600">
                  {historyItems.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* History List Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
              {!historyLoaded ? (
                <div className="py-12 text-center text-xs text-[#64748B]">Loading your history...</div>
              ) : historyItems.length === 0 ? (
                <div className="py-16 text-center text-[#64748B] space-y-2">
                  <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-400 flex items-center justify-center mx-auto mb-2">
                    <History className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-[#0F172A]">No saved generations yet</p>
                  <p className="text-xs max-w-xs mx-auto text-[#64748B]">
                    Any content you generate in the studio will automatically be saved here scoped to your profile.
                  </p>
                </div>
              ) : (
                historyItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl border border-indigo-100/80 bg-white/90 space-y-2.5 transition-all hover:border-indigo-200 hover:bg-indigo-50/25 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                        {item.type.replace(/_/g, " ")}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleDateString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </span>
                    </div>

                    <p className="text-xs text-[#475569] line-clamp-3 leading-relaxed whitespace-pre-wrap font-sans">
                      {item.output || "No content output"}
                    </p>

                    <div className="pt-2 border-t border-indigo-100/70 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => handleReloadHistory(item)}
                        className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Reload in Editor
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            if (item.output) {
                              const ok = await copyText(item.output);
                              if (ok) toast.success("Copied to clipboard!");
                              else toast.error("Could not copy this item.");
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 rounded-full cursor-pointer transition-colors"
                          title="Copy content"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteHistory(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-full cursor-pointer transition-colors"
                          title="Delete history item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Drawer Footer */}
            {historyItems.length > 0 && (
              <div className="p-4 border-t border-indigo-100/70 bg-indigo-50/40 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#64748B]">{historyItems.length} items saved</span>
                <button
                  type="button"
                  onClick={handleClearAllHistory}
                  className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear All History
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );

  if (embedded) return studioBody;

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25">
            <PenTool className="h-5 w-5" />
          </span>
          <span>AI Content Studio</span>
        </span>
      }
      subtitle="Generate high-impact technical resumes, executive cover letters, and outreach with real-time multi-model AI."
      breadcrumbs={[
        { label: "Resume & Jobs", href: "/resume" },
        { label: "AI Content Studio" },
      ]}
      actions={actionButtons}
    >
      {studioBody}
    </PageWrapper>
  );
}
