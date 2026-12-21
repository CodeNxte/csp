"use client";

import React, { useRef, useState } from "react";
import { FileUp, Play, Plus, Sparkles, X } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { Input } from "@/components/ui/Input";
import { apiFetch, apiUpload } from "@/lib/http";

export interface ResumeInterviewQuestion {
  id?: string;
  question: string;
  type?: string;
  category?: string;
  difficulty?: string;
  tips?: string;
  hint?: string;
  expectedCriteria?: string;
}

interface ParsedResumeInfo {
  text: string;
  fileName: string;
  skills: string[];
  projects: Array<{ name?: string; title?: string; description?: string } | string>;
  experience: Array<{ role?: string; company?: string; period?: string } | string>;
}

interface ResumeInterviewTabProps {
  onSessionStarted: (payload: {
    sessionId: number;
    kind: "resume";
    role: string;
    experienceCategory: string;
    adaptiveMode: boolean;
    questions: ResumeInterviewQuestion[];
  }) => void;
}

export function ResumeInterviewTab({ onSessionStarted }: ResumeInterviewTabProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [experienceCategory, setExperienceCategory] = useState("Fresher");
  const [adaptiveMode, setAdaptiveMode] = useState(true);

  const [parsing, setParsing] = useState(false);
  const [starting, setStarting] = useState(false);
  const [parsed, setParsed] = useState<ParsedResumeInfo | null>(null);
  const [skills, setSkills] = useState<string[]>(["React", "TypeScript", "Node.js", "SQL"]);
  const [newSkill, setNewSkill] = useState("");
  const [resumeSummary, setResumeSummary] = useState("");

  const handleUpload = async (file: File) => {
    setParsing(true);
    try {
      const fd = new FormData();
      fd.append("resume", file);
      const res = await apiUpload<ParsedResumeInfo>("/api/interview/parse", fd);
      setParsed(res);
      if (Array.isArray(res.skills) && res.skills.length > 0) {
        setSkills(res.skills);
      }
      setResumeSummary(res.text || "");
      toast.success(`Parsed ${res.fileName || file.name} with PII redaction!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not parse resume.");
    } finally {
      setParsing(false);
    }
  };

  const handleAddSkill = () => {
    const clean = newSkill.trim();
    if (!clean) return;
    if (!skills.some((s) => s.toLowerCase() === clean.toLowerCase())) {
      setSkills((prev) => [...prev, clean]);
    }
    setNewSkill("");
  };

  const handleStart = async () => {
    setStarting(true);
    try {
      const res = await apiFetch<{
        sessionId: number;
        questions?: ResumeInterviewQuestion[];
        targetRole?: string;
      }>("/api/interview/start", {
        method: "POST",
        body: JSON.stringify({
          targetRole,
          experienceCategory,
          skills,
          projects: parsed?.projects || [],
          experience: parsed?.experience || [],
          resumeText: resumeSummary,
        }),
      });
      toast.success("Resume-grounded panel initialized!");
      onSessionStarted({
        sessionId: res.sessionId,
        kind: "resume",
        role: res.targetRole || targetRole,
        experienceCategory,
        adaptiveMode,
        questions: res.questions || [],
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start resume interview.");
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
      <Card className="lg:col-span-7 flex flex-col justify-between space-y-5" padding="md">
        <CardHeader
          title="Resume-Grounded AI Interview"
          subtitle="Upload your PDF/DOCX resume or refine extracted skills so Sphere probes your actual projects."
        />

        <div className="rounded-2xl border-2 border-dashed border-[#CBD4EE] bg-[#F5F6FF]/70 p-5 text-center space-y-3">
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleUpload(f);
            }}
          />
          <div className="flex flex-col items-center gap-2">
            <FileUp className="h-7 w-7 text-[#3185F6]" />
            <p className="text-sm font-bold text-[#111B55]">
              {parsed ? `Loaded: ${parsed.fileName}` : "Upload Resume (PDF, DOCX, TXT)"}
            </p>
            <p className="text-xs text-[#68739B]">
              Personal identifiers (email, phone, addresses) are redacted automatically before AI interview grounding.
            </p>
          </div>
          <Button size="sm" variant="soft" loading={parsing} onClick={() => fileRef.current?.click()}>
            {parsed ? "Replace Resume File" : "Choose Resume File"}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Dropdown
            label="Target Role"
            value={targetRole}
            onChange={setTargetRole}
            options={[
              { value: "Full Stack Developer", label: "Full Stack Developer" },
              { value: "Frontend Developer", label: "Frontend Developer" },
              { value: "Backend Developer", label: "Backend Developer" },
              { value: "AI / ML Engineer", label: "AI / ML Engineer" },
              { value: "Data Analyst", label: "Data Analyst" },
              { value: "Cloud Engineer", label: "Cloud Engineer" },
            ]}
          />
          <Dropdown
            label="Experience Depth"
            value={experienceCategory}
            onChange={setExperienceCategory}
            options={[
              { value: "Fresher", label: "Fresher / Campus" },
              { value: "0–1 Year Experience", label: "0–1 Year Experience" },
              { value: "More Than 1 Year Experience", label: "1+ Years Experience" },
            ]}
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#111B55]">
            Skills to Probe ({skills.length})
          </label>
          <div className="flex flex-wrap gap-1.5">
            {skills.map((sk) => (
              <span
                key={sk}
                className="inline-flex items-center gap-1 rounded-full border border-[#3185F6]/30 bg-[#3185F6]/10 px-2.5 py-1 text-xs font-semibold text-[#3185F6]"
              >
                {sk}
                <button
                  type="button"
                  onClick={() => setSkills((prev) => prev.filter((item) => item !== sk))}
                  aria-label={`Remove ${sk}`}
                  className="hover:text-[#EF4444] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <Input
                placeholder="Add skill or framework (e.g. Redis, Next.js)..."
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
              />
            </div>
            <Button type="button" size="sm" variant="outline" onClick={handleAddSkill}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#111B55]">
            Project / Resume Context Summary (Optional)
          </label>
          <textarea
            rows={3}
            value={resumeSummary}
            onChange={(e) => setResumeSummary(e.target.value)}
            placeholder="Paste project highlights or let the uploaded resume populate this automatically..."
            className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-xs sm:text-sm text-[#111B55]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E1E5F5]">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#111B55] cursor-pointer">
            <input
              type="checkbox"
              checked={adaptiveMode}
              onChange={(e) => setAdaptiveMode(e.target.checked)}
              className="rounded border-[#E1E5F5] accent-[#3185F6]"
            />
            <span>Adaptive Follow-Up Mode (Live AI Probing)</span>
          </label>
          <Button size="lg" loading={starting} onClick={handleStart}>
            <Play className="h-4 w-4" />
            <span>Start Resume Interview</span>
          </Button>
        </div>
      </Card>

      <Card tint="lavender" className="lg:col-span-5 flex flex-col justify-between space-y-4" padding="md">
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7138E8]">
            <Sparkles className="h-4 w-4" />
            <span>Extracted Resume Preview</span>
          </div>

        {!parsed ? (
          <div className="rounded-2xl bg-white border border-[#E1E5F5] p-4 space-y-2 text-xs text-[#68739B]">
            <p className="font-bold text-[#111B55]">How Resume Grounding Works</p>
            <p>1. Upload a PDF/DOCX resume or select your skills manually.</p>
            <p>2. Sphere strips PII, reads your projects and stack, and builds targeted architectural &amp; debugging questions.</p>
            <p>3. Strong answers escalate difficulty; brief answers trigger dynamic follow-ups.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {parsed.projects.length > 0 && (
              <div className="rounded-2xl bg-white border border-[#E1E5F5] p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#111B55]">Detected Projects ({parsed.projects.length})</p>
                {parsed.projects.slice(0, 4).map((p, idx) => (
                  <div key={idx} className="rounded-xl bg-[#F5F6FF] p-2.5 text-xs">
                    <p className="font-bold text-[#3185F6]">
                      {typeof p === "string" ? p : p.name || p.title || `Project ${idx + 1}`}
                    </p>
                    {typeof p !== "string" && p.description && (
                      <p className="text-[#68739B] mt-0.5 line-clamp-2">{p.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {parsed.experience.length > 0 && (
              <div className="rounded-2xl bg-white border border-[#E1E5F5] p-3.5 space-y-2">
                <p className="text-xs font-bold text-[#111B55]">Detected Experience ({parsed.experience.length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {parsed.experience.slice(0, 4).map((ex, idx) => (
                    <Badge key={idx} tone="blue">
                      {typeof ex === "string" ? ex : `${ex.role || "Role"} ${ex.company ? `@ ${ex.company}` : ""}`}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        </div>

        <div className="pt-3 border-t border-[#7138E8]/15 flex items-center justify-between text-xs font-semibold text-[#475280]">
          <span>PII Redaction: Active</span>
          <span className="text-[#7138E8] font-bold">{skills.length} skills targeted</span>
        </div>
      </Card>
    </div>
  );
}
