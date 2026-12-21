"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Download,
  FileText,
  FileUp,
  History,
  Plus,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiDownload, apiFetch, apiUpload } from "@/lib/http";
import {
  ResumeOptimizeAndAuditModal,
} from "@/modules/resume/ResumeOptimizeAndAuditModal";
import type {
  ResumeContent,
  ResumeEducationEntry,
  ResumeExperienceEntry,
  ResumeProjectEntry,
} from "@/modules/resume/contentModel";

interface LegacyCompatContent extends ResumeContent {
  fullName?: string;
  title?: string;
  email?: string;
  phone?: string;
  location?: string;
}

interface ResumeRecord {
  id: number;
  title: string;
  template: string;
  atsScore: number | null;
  jobDescription?: string | null;
  shareToken?: string | null;
  content: LegacyCompatContent;
  updated_at: string;
}

type EditorSection = "personal" | "summary" | "experience" | "projects" | "education";

const FIELD_AI_ACTIONS = [
  { value: "improve_summary", label: "Polish Summary Tone" },
  { value: "quantify_impact", label: "Quantify Impact (Metrics)" },
  { value: "add_action_verbs", label: "Stronger Action Verbs" },
  { value: "tailor_to_jd", label: "Tailor to Target JD" },
  { value: "fix_grammar", label: "Fix Grammar & Clarity" },
];

export function ResumeWorkbench() {
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [sectionTab, setSectionTab] = useState<EditorSection>("personal");

  const [title, setTitle] = useState("Full Stack Developer Resume");
  const [template, setTemplate] = useState("modern");
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [github, setGithub] = useState("");
  const [summary, setSummary] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [certificationsText, setCertificationsText] = useState("");
  const [expList, setExpList] = useState<ResumeExperienceEntry[]>([]);
  const [eduList, setEduList] = useState<ResumeEducationEntry[]>([]);
  const [projList, setProjList] = useState<ResumeProjectEntry[]>([]);
  const [jobDescription, setJobDescription] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [improving, setImproving] = useState(false);
  const [aiActionKey, setAiActionKey] = useState("improve_summary");
  const [aiResultText, setAiResultText] = useState<string | null>(null);

  const [shareModalUrl, setShareModalUrl] = useState<string | null>(null);
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [auditInitialTab, setAuditInitialTab] = useState<"optimize" | "ats" | "snapshots">("optimize");

  const hydrateForm = (rec: ResumeRecord) => {
    const c = (rec.content || {}) as LegacyCompatContent;
    const pi = c.personalInfo || {};
    setActiveId(rec.id);
    setTitle(rec.title || "Resume");
    setTemplate(rec.template || "modern");
    setJobDescription(rec.jobDescription || "");
    setFullName(pi.fullName || c.fullName || "");
    setHeadline(pi.headline || c.title || "");
    setEmail(pi.email || c.email || "");
    setPhone(pi.phone || c.phone || "");
    setLocation(pi.location || c.location || "");
    setLinkedin(pi.linkedin || "");
    setGithub(pi.github || "");
    setSummary(c.summary || "");
    setSkillsText(Array.isArray(c.skills) ? c.skills.join(", ") : "");
    setCertificationsText(Array.isArray(c.certifications) ? c.certifications.join(", ") : "");

    const rawExp = Array.isArray(c.experience) ? (c.experience as unknown as Array<Record<string, unknown>>) : [];
    setExpList(
      rawExp.map((e, i) => ({
        id: String(e.id || `exp-${i}`),
        role: String(e.role || ""),
        company: String(e.company || ""),
        startDate: String(e.startDate || e.period || ""),
        endDate: String(e.endDate || ""),
        current: Boolean(e.current),
        bullets: Array.isArray(e.bullets)
          ? e.bullets.map(String)
          : Array.isArray(e.highlights)
            ? (e.highlights as unknown[]).map(String)
            : [],
      })),
    );

    const rawProj = Array.isArray(c.projects) ? (c.projects as unknown as Array<Record<string, unknown>>) : [];
    setProjList(
      rawProj.map((p, i) => ({
        id: String(p.id || `proj-${i}`),
        name: String(p.name || ""),
        techStack: Array.isArray(p.techStack)
          ? p.techStack.map(String)
          : typeof p.stack === "string"
            ? p.stack.split(",").map((s) => s.trim()).filter(Boolean)
            : [],
        link: typeof p.link === "string" ? p.link : "",
        bullets: Array.isArray(p.bullets)
          ? p.bullets.map(String)
          : typeof p.summary === "string" && p.summary
            ? [p.summary]
            : [],
      })),
    );

    const rawEdu = Array.isArray(c.education) ? (c.education as unknown as Array<Record<string, unknown>>) : [];
    setEduList(
      rawEdu.map((ed, i) => ({
        id: String(ed.id || `edu-${i}`),
        degree: String(ed.degree || ""),
        institution: String(ed.institution || ""),
        year: String(ed.year || ""),
        gpa: String(ed.gpa || ed.score || ""),
      })),
    );
  };

  const loadResumes = async (selectId?: number) => {
    try {
      const res = await apiFetch<{ resumes: ResumeRecord[] }>("/api/resume");
      const list = res.resumes || [];
      setResumes(list);
      const target = selectId ? list.find((r) => r.id === selectId) : list[0];
      if (target) hydrateForm(target);
    } catch {
      toast.error("Could not load saved resumes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadResumes();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const buildPayload = () => ({
    title,
    template,
    jobDescription,
    content: {
      personalInfo: {
        fullName,
        headline,
        email,
        phone,
        location,
        linkedin,
        github,
      },
      summary,
      skills: skillsText.split(",").map((s) => s.trim()).filter(Boolean),
      certifications: certificationsText.split(",").map((s) => s.trim()).filter(Boolean),
      experience: expList,
      projects: projList,
      education: eduList,
    },
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      if (activeId) {
        const res = await apiFetch<{ resume: ResumeRecord }>(`/api/resume/${activeId}`, {
          method: "PUT",
          body: JSON.stringify(buildPayload()),
        });
        if (res.resume) {
          setResumes((prev) => prev.map((r) => (r.id === activeId ? res.resume : r)));
        }
        toast.success("Resume saved!");
      } else {
        const created = await apiFetch<{ resume: ResumeRecord }>("/api/resume", {
          method: "POST",
          body: JSON.stringify(buildPayload()),
        });
        if (created.resume) {
          setResumes((prev) => [created.resume, ...prev]);
          hydrateForm(created.resume);
        }
        toast.success("New resume created!");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save resume.");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateBlank = async () => {
    try {
      const created = await apiFetch<{ resume: ResumeRecord }>("/api/resume", {
        method: "POST",
        body: JSON.stringify({ title: `Resume Draft ${resumes.length + 1}`, template: "modern" }),
      });
      if (created.resume) {
        setResumes((prev) => [created.resume, ...prev]);
        hydrateForm(created.resume);
        toast.success("Blank resume created.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create resume.");
    }
  };

  const handleDuplicate = async () => {
    if (!activeId) return;
    try {
      const res = await apiFetch<{ resume: ResumeRecord }>(`/api/resume/${activeId}/duplicate`, {
        method: "POST",
        body: JSON.stringify({ versionLabel: "Tailored Copy" }),
      });
      if (res.resume) {
        setResumes((prev) => [res.resume, ...prev]);
        hydrateForm(res.resume);
        toast.success("Resume duplicated as a tailored copy.");
      }
    } catch {
      toast.error("Could not duplicate resume.");
    }
  };

  const handleDelete = async () => {
    if (!activeId) return;
    try {
      await apiFetch(`/api/resume/${activeId}`, { method: "DELETE" });
      const remaining = resumes.filter((r) => r.id !== activeId);
      setResumes(remaining);
      if (remaining[0]) hydrateForm(remaining[0]);
      else setActiveId(null);
      toast.success("Resume deleted.");
    } catch {
      toast.error("Could not delete resume.");
    }
  };

  const handleShare = async () => {
    if (!activeId) return;
    try {
      const res = await apiFetch<{ shareUrl: string; shareToken: string }>(`/api/resume/${activeId}/share`, {
        method: "POST",
      });
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      setShareModalUrl(`${origin}/resume/shared/${res.shareToken}`);
    } catch {
      toast.error("Could not generate share link.");
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeId) return;
    const fd = new FormData();
    fd.append("resume", file);
    try {
      const res = await apiUpload<{
        name?: string;
        email?: string;
        phone?: string;
        location?: string;
        skills?: string[];
        summary?: string;
      }>(`/api/resume/${activeId}/import`, fd);
      if (res.name) setFullName(res.name);
      if (res.email) setEmail(res.email);
      if (res.phone) setPhone(res.phone);
      if (res.location) setLocation(res.location);
      if (res.skills?.length) setSkillsText(res.skills.join(", "));
      if (res.summary) setSummary(res.summary);
      toast.success("Resume imported into editor! Review and click Save Changes.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not import resume file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleRunFieldAiAction = async () => {
    if (!activeId) return;
    setImproving(true);
    try {
      const res = await apiFetch<{ suggestion?: string; improvedText?: string; result?: string }>(
        `/api/resume/${activeId}/ai-action`,
        {
          method: "POST",
          body: JSON.stringify({
            action: aiActionKey,
            fieldPath: "summary",
            currentText: summary,
            jobDescription,
          }),
        },
      );
      const next = res.suggestion || res.improvedText || res.result || "";
      if (next) setAiResultText(next);
      else toast.error("No suggestion returned.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI action unavailable right now.");
    } finally {
      setImproving(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper title="Resume Workbench" subtitle="Loading your structured resume editor...">
        <LoadingSkeleton className="h-96" />
      </PageWrapper>
    );
  }

  const skillChips = skillsText.split(",").map((s) => s.trim()).filter(Boolean);
  const certChips = certificationsText.split(",").map((s) => s.trim()).filter(Boolean);

  return (
    <PageWrapper
      title="Resume & ATS Workbench"
      subtitle="Full multi-section resume studio with AI tailoring, version snapshots, shareable links, and PDF/DOCX/JSON exports."
      icon={<FileText className="h-5 w-5" />}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {activeId && (
            <Button variant="soft" size="sm" onClick={() => { setAuditInitialTab("optimize"); setAuditModalOpen(true); }}>
              <Wand2 className="h-3.5 w-3.5" />
              <span>AI Optimize &amp; JD</span>
            </Button>
          )}
          <Button size="sm" loading={saving} onClick={handleSave}>
            <Save className="h-3.5 w-3.5" />
            <span>Save Resume</span>
          </Button>
        </div>
      }
    >
      {/* Secondary Document Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] border border-[#E1E5F5] bg-white/95 backdrop-blur-xs px-4 py-2.5 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCreateBlank}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Draft</span>
          </Button>
          {activeId && (
            <>
              <label className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E5F5] bg-white px-3.5 h-9 text-xs font-semibold text-[#111B55] hover:border-[#3185F6]/50 hover:bg-[#F5F6FF] cursor-pointer whitespace-nowrap transition-colors">
                <FileUp className="h-3.5 w-3.5 text-[#3185F6]" />
                <span>Import File</span>
                <input type="file" accept=".pdf,.doc,.docx,.txt" className="sr-only" onChange={handleImportFile} />
              </label>
              <Button variant="outline" size="sm" onClick={() => { setAuditInitialTab("snapshots"); setAuditModalOpen(true); }}>
                <History className="h-3.5 w-3.5 text-[#7138E8]" />
                <span>Snapshots</span>
              </Button>
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="h-3.5 w-3.5 text-[#3185F6]" />
                <span>Share Link</span>
              </Button>
            </>
          )}
        </div>
        {activeId && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void apiDownload(`/api/resume/${activeId}/download/pdf`, `${title || "resume"}.pdf`).catch((e) => toast.error(e.message))}
            >
              <Download className="h-3.5 w-3.5 text-[#3185F6]" />
              <span>Export PDF</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void apiDownload(`/api/resume/${activeId}/download/docx`, `${title || "resume"}.docx`).catch((e) => toast.error(e.message))}
            >
              <Download className="h-3.5 w-3.5 text-[#7138E8]" />
              <span>Export DOCX</span>
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
        {/* Left Structured Editor */}
        <Card className="lg:col-span-6 h-full flex flex-col justify-between space-y-4" padding="md">
          <CardHeader
            title="Resume Section Editor"
            subtitle="Edit any section below; changes reflect immediately in the preview."
            action={
              <div className="flex items-center gap-2">
                {activeId && (
                  <>
                    <button type="button" onClick={handleDuplicate} title="Duplicate Draft" className="text-xs font-bold text-[#7138E8] hover:underline cursor-pointer">
                      Duplicate
                    </button>
                    <button type="button" onClick={handleDelete} title="Delete Draft" className="text-xs font-bold text-[#EF476F] hover:underline cursor-pointer">
                      Delete
                    </button>
                  </>
                )}
                <Link href="/ats-check" className="text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap">
                  ATS Scanner
                </Link>
              </div>
            }
          />

          {resumes.length > 0 && (
            <Dropdown
              label="Active Resume Draft"
              value={activeId ? String(activeId) : ""}
              onChange={(id) => {
                const found = resumes.find((r) => String(r.id) === id);
                if (found) hydrateForm(found);
              }}
              options={resumes.map((r) => ({
                value: String(r.id),
                label: r.title,
                sublabel: r.atsScore ? `ATS ${r.atsScore}%` : "Draft",
              }))}
            />
          )}

          {/* Editor Section Switcher */}
          <div className="flex flex-wrap gap-1.5 border-b border-[#E1E5F5] pb-3">
            {(
              [
                { id: "personal", label: "Header & Links" },
                { id: "summary", label: "Summary & Skills" },
                { id: "experience", label: `Experience (${expList.length})` },
                { id: "projects", label: `Projects (${projList.length})` },
                { id: "education", label: `Education (${eduList.length})` },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSectionTab(s.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  sectionTab === s.id
                    ? "bg-brand-gradient text-white shadow-sm"
                    : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {sectionTab === "personal" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input label="Document Title" value={title} onChange={(e) => setTitle(e.target.value)} />
                <Dropdown
                  label="Template Style"
                  value={template}
                  onChange={setTemplate}
                  options={[
                    { value: "modern", label: "Modern Clean" },
                    { value: "classic", label: "Executive Classic" },
                    { value: "executive", label: "Purple Executive" },
                    { value: "minimal", label: "Minimal Compact" },
                  ]}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                <Input label="Target Role / Headline" value={headline} onChange={(e) => setHeadline(e.target.value)} />
                <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
                <Input label="LinkedIn URL" value={linkedin} onChange={(e) => setLinkedin(e.target.value)} placeholder="linkedin.com/in/..." />
              </div>
              <Input label="GitHub URL" value={github} onChange={(e) => setGithub(e.target.value)} placeholder="github.com/..." />
            </div>
          )}

          {sectionTab === "summary" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111B55]">Professional Summary</label>
                <textarea
                  rows={4}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
                />
                {activeId && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <div className="w-52">
                      <Dropdown
                        value={aiActionKey}
                        onChange={setAiActionKey}
                        options={FIELD_AI_ACTIONS}
                      />
                    </div>
                    <Button size="sm" variant="soft" loading={improving} onClick={handleRunFieldAiAction}>
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>Run Field AI</span>
                    </Button>
                  </div>
                )}
                {aiResultText && (
                  <div className="rounded-xl border border-[#7138E8]/25 bg-[#F0EBFF]/60 p-3 space-y-2 text-xs">
                    <p className="font-bold text-[#111B55]">AI Suggestion Preview</p>
                    <p className="text-[#111B55]">{aiResultText}</p>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => { setSummary(aiResultText); setAiResultText(null); toast.success("Applied to summary!"); }}>
                        Apply Suggestion
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setAiResultText(null)}>
                        Dismiss
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <Input
                label="Technical Skills (Comma separated)"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="TypeScript, React, Next.js, Node.js, PostgreSQL"
              />
              <Input
                label="Certifications (Comma separated)"
                value={certificationsText}
                onChange={(e) => setCertificationsText(e.target.value)}
                placeholder="AWS Cloud Practitioner, Meta Frontend..."
              />
            </div>
          )}

          {sectionTab === "experience" && (
            <div className="space-y-4">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setExpList((p) => [
                    ...p,
                    { id: `exp-${Date.now()}`, role: "", company: "", startDate: "", endDate: "Present", bullets: [""] },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Experience
              </Button>
              {expList.map((exp, idx) => (
                <div key={exp.id || idx} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/55 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#111B55]">Role #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setExpList((p) => p.filter((_, i) => i !== idx))}
                      className="text-xs font-semibold text-[#EF476F] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Input
                      label="Role / Title"
                      value={exp.role}
                      onChange={(e) =>
                        setExpList((p) => p.map((x, i) => (i === idx ? { ...x, role: e.target.value } : x)))
                      }
                    />
                    <Input
                      label="Company"
                      value={exp.company}
                      onChange={(e) =>
                        setExpList((p) => p.map((x, i) => (i === idx ? { ...x, company: e.target.value } : x)))
                      }
                    />
                    <Input
                      label="Start Date"
                      value={exp.startDate || ""}
                      onChange={(e) =>
                        setExpList((p) => p.map((x, i) => (i === idx ? { ...x, startDate: e.target.value } : x)))
                      }
                      placeholder="Jan 2024"
                    />
                    <Input
                      label="End Date"
                      value={exp.endDate || ""}
                      onChange={(e) =>
                        setExpList((p) => p.map((x, i) => (i === idx ? { ...x, endDate: e.target.value } : x)))
                      }
                      placeholder="Present"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#111B55]">Impact Bullets (One per line)</label>
                    <textarea
                      rows={3}
                      value={(exp.bullets || []).join("\n")}
                      onChange={(e) =>
                        setExpList((p) =>
                          p.map((x, i) => (i === idx ? { ...x, bullets: e.target.value.split("\n") } : x)),
                        )
                      }
                      className="w-full rounded-xl border border-[#E1E5F5] bg-white p-2.5 text-xs text-[#111B55]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {sectionTab === "projects" && (
            <div className="space-y-4">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setProjList((p) => [
                    ...p,
                    { id: `proj-${Date.now()}`, name: "", techStack: [], link: "", bullets: [""] },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Project
              </Button>
              {projList.map((proj, idx) => (
                <div key={proj.id || idx} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/55 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#111B55]">Project #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setProjList((p) => p.filter((_, i) => i !== idx))}
                      className="text-xs font-semibold text-[#EF476F] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Input
                      label="Project Name"
                      value={proj.name}
                      onChange={(e) =>
                        setProjList((p) => p.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                      }
                    />
                    <Input
                      label="Tech Stack (Comma separated)"
                      value={(proj.techStack || []).join(", ")}
                      onChange={(e) =>
                        setProjList((p) =>
                          p.map((x, i) =>
                            i === idx
                              ? { ...x, techStack: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }
                              : x,
                          ),
                        )
                      }
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Key outcomes (one per line)"
                    value={(proj.bullets || []).join("\n")}
                    onChange={(e) =>
                      setProjList((p) =>
                        p.map((x, i) => (i === idx ? { ...x, bullets: e.target.value.split("\n") } : x)),
                      )
                    }
                    className="w-full rounded-xl border border-[#E1E5F5] bg-white p-2.5 text-xs text-[#111B55]"
                  />
                </div>
              ))}
            </div>
          )}

          {sectionTab === "education" && (
            <div className="space-y-4">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setEduList((p) => [...p, { id: `edu-${Date.now()}`, degree: "", institution: "", year: "", gpa: "" }])
                }
              >
                <Plus className="h-3.5 w-3.5" /> Add Education
              </Button>
              {eduList.map((ed, idx) => (
                <div key={ed.id || idx} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/55 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#111B55]">Education #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setEduList((p) => p.filter((_, i) => i !== idx))}
                      className="text-xs font-semibold text-[#EF476F] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <Input
                      label="Degree"
                      value={ed.degree}
                      onChange={(e) =>
                        setEduList((p) => p.map((x, i) => (i === idx ? { ...x, degree: e.target.value } : x)))
                      }
                    />
                    <Input
                      label="Institution"
                      value={ed.institution}
                      onChange={(e) =>
                        setEduList((p) => p.map((x, i) => (i === idx ? { ...x, institution: e.target.value } : x)))
                      }
                    />
                    <Input
                      label="Graduation Year"
                      value={ed.year || ""}
                      onChange={(e) =>
                        setEduList((p) => p.map((x, i) => (i === idx ? { ...x, year: e.target.value } : x)))
                      }
                    />
                    <Input
                      label="CGPA / Grade"
                      value={ed.gpa || ""}
                      onChange={(e) =>
                        setEduList((p) => p.map((x, i) => (i === idx ? { ...x, gpa: e.target.value } : x)))
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Right Live A4 Sheet Preview */}
        <Card className="lg:col-span-6 h-full flex flex-col justify-between bg-[#F5F6FF]/85" padding="md">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#7138E8]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#68739B]">
                Live A4 Preview ({template})
              </span>
            </div>
            <div className="flex items-center gap-2">
              {activeId && (
                <button
                  type="button"
                  onClick={() => void apiDownload(`/api/resume/${activeId}/export/json`, `${title || "resume"}.json`).catch(() => toast.error("Export failed"))}
                  className="text-xs font-bold text-[#3185F6] hover:underline cursor-pointer"
                >
                  Export JSON
                </button>
              )}
              <Badge tone="blue">ATS Safe Layout</Badge>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E1E5F5] bg-white p-6 sm:p-8 shadow-card space-y-5 text-[#111B55]">
            <div className={`pb-4 ${template === "minimal" ? "" : "border-b border-[#E1E5F5]"}`}>
              <h2 className="text-2xl font-extrabold tracking-tight">{fullName || "Your Full Name"}</h2>
              <p className={`text-sm font-semibold mt-0.5 ${template === "executive" ? "text-[#7138E8]" : "text-[#3185F6]"}`}>
                {headline || "Software Engineer"}
              </p>
              <p className="text-xs text-[#68739B] mt-1">
                {[email, phone, location, linkedin, github].filter(Boolean).join(" · ") || "email@example.com · City, Country"}
              </p>
            </div>

            {summary && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-1.5">Summary</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-[#111B55]">{summary}</p>
              </div>
            )}

            {skillChips.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-2">Technical Skills</h3>
                <div className="flex flex-wrap gap-1.5">
                  {skillChips.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-md bg-[#F5F6FF] border border-[#E1E5F5] px-2 py-0.5 text-xs font-semibold text-[#111B55]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {expList.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-2">Experience</h3>
                <div className="space-y-3">
                  {expList.map((e, idx) => (
                    <div key={e.id || idx}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-bold">{e.role || "Role"} — {e.company || "Company"}</p>
                        <span className="text-xs text-[#68739B]">
                          {[e.startDate, e.current ? "Present" : e.endDate].filter(Boolean).join(" – ")}
                        </span>
                      </div>
                      <ul className="mt-1 list-disc pl-4 space-y-1 text-xs text-[#68739B]">
                        {(e.bullets || []).filter(Boolean).map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {projList.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-2">Key Projects</h3>
                <div className="space-y-2.5">
                  {projList.map((p, idx) => (
                    <div key={p.id || idx}>
                      <p className="text-xs sm:text-sm font-bold">
                        {p.name || "Project"}
                        {p.techStack?.length ? (
                          <span className="font-normal text-[#68739B]"> ({p.techStack.join(", ")})</span>
                        ) : null}
                      </p>
                      <ul className="mt-0.5 list-disc pl-4 space-y-0.5 text-xs text-[#68739B]">
                        {(p.bullets || []).filter(Boolean).map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {eduList.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-2">Education</h3>
                <div className="space-y-1.5">
                  {eduList.map((ed, idx) => (
                    <div key={ed.id || idx} className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-bold">{ed.degree} — {ed.institution}</span>
                      <span className="text-[#68739B]">{[ed.year, ed.gpa].filter(Boolean).join(" · ")}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {certChips.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-1.5">Certifications</h3>
                <p className="text-xs text-[#68739B]">{certChips.join(" · ")}</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Share Link Modal */}
      <Modal
        open={Boolean(shareModalUrl)}
        onClose={() => setShareModalUrl(null)}
        title="Shareable Public Resume Link"
        subtitle="Anyone with this link can view a read-only copy of your resume."
      >
        {shareModalUrl && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl border border-[#E1E5F5] bg-[#F5F6FF] p-3 text-xs text-[#111B55] break-all">
              {shareModalUrl}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={async () => {
                  await navigator.clipboard.writeText(shareModalUrl);
                  toast.success("Copied share link!");
                }}
              >
                <Copy className="h-3.5 w-3.5" /> Copy URL
              </Button>
              <Link
                href={shareModalUrl.replace(/^https?:\/\/[^/]+/, "")}
                className="inline-flex items-center rounded-full bg-brand-gradient px-4 py-2 text-xs font-semibold text-white"
              >
                Preview Public Page
              </Link>
            </div>
          </div>
        )}
      </Modal>

      <ResumeOptimizeAndAuditModal
        open={auditModalOpen}
        initialTab={auditInitialTab}
        resumeId={activeId}
        jobDescription={jobDescription}
        onJobDescriptionChange={setJobDescription}
        onClose={() => setAuditModalOpen(false)}
        onRefreshResume={() => loadResumes(activeId || undefined)}
        onSelectResumeId={(id) => {
          const found = resumes.find((r) => r.id === id);
          if (found) hydrateForm(found);
        }}
      />
    </PageWrapper>
  );
}

export default ResumeWorkbench;
