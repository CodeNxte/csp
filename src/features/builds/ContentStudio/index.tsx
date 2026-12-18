"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Download, PenTool, Sparkles } from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/http";

interface HistoryEntry {
  id: number;
  type: string;
  output: string;
  created_at: string;
}

export function ContentStudio() {
  const [contentType, setContentType] = useState("resume_bullets");
  const [targetRole, setTargetRole] = useState("Full Stack Developer");
  const [companyName, setCompanyName] = useState("");
  const [tone, setTone] = useState("confident");
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [output, setOutput] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [copied, setCopied] = useState(false);

  const loadHistory = async () => {
    try {
      const res = await apiFetch<{ history?: HistoryEntry[] }>("/api/content-studio/history");
      setHistory(res.history || []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadHistory();
    });
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setGenerating(true);
    try {
      const res = await apiFetch<{ content?: string; output?: string }>("/api/content-studio/generate", {
        method: "POST",
        body: JSON.stringify({
          contentType,
          targetRole,
          companyName,
          tone,
          prompt: prompt.trim(),
        }),
      });
      setOutput(res.content || res.output || "");
      toast.success("Content generated!");
      await loadHistory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not generate content.");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Copied to clipboard!");
  };

  const handleDownloadTxt = () => {
    if (!output) return;
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${contentType}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <PageWrapper
      title="AI Content Studio"
      subtitle="Generate metric-driven resume bullets, tailored cover letters, and LinkedIn outreach."
      icon={<PenTool className="h-5 w-5" />}
      actions={
        <Link
          href="/resume"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E5F5] bg-white px-4 h-9 text-xs font-semibold text-[#111B55] hover:border-[#3185F6]"
        >
          <span>Open Resume Builder</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5" padding="md">
          <CardHeader title="Prompt Composer" subtitle="Pick a format and share project context." />
          <form onSubmit={handleGenerate} className="space-y-4">
            <Dropdown
              label="Format"
              value={contentType}
              onChange={setContentType}
              options={[
                { value: "resume_bullets", label: "Resume Impact Bullets (X-Y-Z)" },
                { value: "cover_letter", label: "Tailored Cover Letter" },
                { value: "skill_summary", label: "LinkedIn Headline & Summary" },
                { value: "cold_outreach", label: "Recruiter Outreach Message" },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input label="Target Role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
              <Input label="Company (Optional)" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Stripe" />
            </div>
            <Dropdown
              label="Tone"
              value={tone}
              onChange={setTone}
              options={[
                { value: "confident", label: "Executive & Confident" },
                { value: "technical", label: "Engineering-Focused" },
                { value: "concise", label: "Ultra-Concise" },
              ]}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111B55]">Project or Achievement Context</label>
              <textarea
                rows={4}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe what you built, stack used, and measurable outcomes..."
                className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
              />
            </div>
            <Button type="submit" fullWidth size="lg" loading={generating}>
              <Sparkles className="h-4 w-4" />
              <span>Generate Draft</span>
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 flex flex-col justify-between" padding="md">
          <div>
            <CardHeader
              title="Generated Draft"
              subtitle={
                output
                  ? `${output.trim().split(/\s+/).length} words · Edit freely before copying or exporting`
                  : "Review, edit, and copy directly into your resume or applications."
              }
              action={
                output ? (
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={handleDownloadTxt}>
                      <Download className="h-3.5 w-3.5" />
                      <span>.TXT</span>
                    </Button>
                    <Button size="sm" variant="soft" onClick={handleCopy}>
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? "Copied" : "Copy"}</span>
                    </Button>
                  </div>
                ) : null
              }
            />
            {output ? (
              <textarea
                rows={10}
                value={output}
                onChange={(e) => setOutput(e.target.value)}
                className="w-full rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4 text-sm leading-relaxed text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-[#E1E5F5] bg-[#F5F6FF]/50 py-16 text-center text-sm text-[#68739B]">
                Your generated bullets or cover letter will appear here.
              </div>
            )}
          </div>

          {history.length > 0 && (
            <div className="mt-6 pt-4 border-t border-[#E1E5F5] space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">Recent Generations ({history.length})</p>
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {history.slice(0, 8).map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setOutput(h.output)}
                    className="w-full text-left rounded-xl border border-[#E1E5F5] bg-white p-3 hover:border-[#3185F6]/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="purple">{h.type}</Badge>
                      <span className="text-[11px] text-[#68739B]">
                        {new Date(h.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-[#68739B] mt-1 line-clamp-2">{h.output}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </PageWrapper>
  );
}

export default ContentStudio;
