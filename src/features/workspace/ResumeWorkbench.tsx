"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  FileText,
  Plus,
  Save,
  Sparkles,
  Wand2,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Dropdown } from "@/components/ui/Dropdown";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch } from "@/lib/http";

interface ResumeContentShape {
  fullName?: string;
  title?: string;
  email?: string;
  phone?: string;
  location?: string;
  summary?: string;
  skills?: string[];
  experience?: Array<{ role: string; company: string; period: string; highlights: string[] }>;
  education?: Array<{ degree: string; institution: string; year: string; score?: string }>;
  projects?: Array<{ name: string; stack: string; summary: string }>;
}

interface ResumeRecord {
  id: number;
  title: string;
  template: string;
  atsScore: number | null;
  content: ResumeContentShape;
  updated_at: string;
}

export function ResumeWorkbench() {
  const [resumes, setResumes] = useState<ResumeRecord[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [title, setTitle] = useState("Full Stack Developer Resume");
  const [template, setTemplate] = useState("modern");
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [summary, setSummary] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [expList, setExpList] = useState<NonNullable<ResumeContentShape["experience"]>>([]);
  const [eduList, setEduList] = useState<NonNullable<ResumeContentShape["education"]>>([]);
  const [projList, setProjList] = useState<NonNullable<ResumeContentShape["projects"]>>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [improving, setImproving] = useState(false);

  const hydrateForm = (rec: ResumeRecord) => {
    const c = (rec.content || {}) as ResumeContentShape;
    setActiveId(rec.id);
    setTitle(rec.title || "Resume");
    setTemplate(rec.template || "modern");
    setFullName(c.fullName || "");
    setHeadline(c.title || "");
    setEmail(c.email || "");
    setPhone(c.phone || "");
    setLocation(c.location || "");
    setSummary(c.summary || "");
    setSkillsText(Array.isArray(c.skills) ? c.skills.join(", ") : "");
    setExpList(Array.isArray(c.experience) ? c.experience : []);
    setEduList(Array.isArray(c.education) ? c.education : []);
    setProjList(Array.isArray(c.projects) ? c.projects : []);
  };

  useEffect(() => {
    apiFetch<{ resumes: ResumeRecord[] }>("/api/resume")
      .then((res) => {
        const list = res.resumes || [];
        setResumes(list);
        if (list.length > 0) hydrateForm(list[0]);
      })
      .catch(() => {
        toast.error("Could not load saved resumes.");
      })
      .finally(() => setLoading(false));
  }, []);

  const buildPayload = () => ({
    title,
    template,
    content: {
      fullName,
      title: headline,
      email,
      phone,
      location,
      summary,
      skills: skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      experience: expList,
      education: eduList,
      projects: projList,
    },
  });

  const handleSave = async () => {
    setSaving(true);
    try {
      if (activeId) {
        await apiFetch(`/api/resume/${activeId}`, {
          method: "PUT",
          body: JSON.stringify(buildPayload()),
        });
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

  const handleAiImprove = async () => {
    if (!activeId) return;
    setImproving(true);
    try {
      const res = await apiFetch<{ improvedSummary?: string; suggestions?: string[] }>(
        `/api/resume/${activeId}/improve`,
        {
          method: "POST",
          body: JSON.stringify(buildPayload()),
        },
      );
      if (res.improvedSummary) setSummary(res.improvedSummary);
      toast.success("AI refined your summary with metric-led framing.");
    } catch {
      toast.error("AI polish unavailable right now.");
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

  const skillChips = skillsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <PageWrapper
      title="Resume & ATS Workbench"
      subtitle="Craft clean, single-column ATS-readable resumes with live preview and export."
      icon={<FileText className="h-5 w-5" />}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleCreateBlank}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Draft</span>
          </Button>
          {activeId && (
            <>
              <Button variant="soft" size="sm" loading={improving} onClick={handleAiImprove}>
                <Wand2 className="h-3.5 w-3.5" />
                <span>AI Polish</span>
              </Button>
              <a
                href={`/api/resume/${activeId}/download/pdf`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E5F5] bg-white px-3.5 h-9 text-xs font-semibold text-[#111B55] hover:border-[#3185F6]/50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#3185F6]" />
                <span>PDF</span>
              </a>
              <a
                href={`/api/resume/${activeId}/download/docx`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E5F5] bg-white px-3.5 h-9 text-xs font-semibold text-[#111B55] hover:border-[#3185F6]/50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#7138E8]" />
                <span>DOCX</span>
              </a>
            </>
          )}
          <Button size="sm" loading={saving} onClick={handleSave}>
            <Save className="h-3.5 w-3.5" />
            <span>Save Changes</span>
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Editor */}
        <Card className="lg:col-span-6 space-y-4" padding="md">
          <CardHeader
            title="Resume Content Editor"
            subtitle="All edits sync cleanly to ATS scans and exports."
            action={
              <Link
                href="/ats-check"
                className="text-xs font-bold text-[#3185F6] hover:underline whitespace-nowrap"
              >
                Scan ATS Fit
              </Link>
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Document Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Dropdown
              label="Template Style"
              value={template}
              onChange={setTemplate}
              options={[
                { value: "modern", label: "Modern Clean" },
                { value: "classic", label: "Executive Classic" },
                { value: "compact", label: "Technical Compact" },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Target Role / Headline" value={headline} onChange={(e) => setHeadline(e.target.value)} />
            <Input label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>

          <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#111B55]">Professional Summary</label>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
            />
          </div>

          <Input
            label="Skills (Comma separated)"
            value={skillsText}
            onChange={(e) => setSkillsText(e.target.value)}
            placeholder="TypeScript, React, Next.js, Node.js, PostgreSQL"
          />
        </Card>

        {/* Right Live Sheet Preview */}
        <Card className="lg:col-span-6 bg-[#F5F6FF]/85" padding="md">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#7138E8]" />
              <span className="text-xs font-bold uppercase tracking-wider text-[#68739B]">
                Live A4 Preview ({template})
              </span>
            </div>
            <Badge tone="blue">ATS Safe Layout</Badge>
          </div>

          <div className="rounded-2xl border border-[#E1E5F5] bg-white p-6 sm:p-8 shadow-card space-y-5 text-[#111B55]">
            <div className="border-b border-[#E1E5F5] pb-4">
              <h2 className="text-2xl font-extrabold tracking-tight">
                {fullName || "Your Full Name"}
              </h2>
              <p className="text-sm font-semibold text-[#3185F6] mt-0.5">
                {headline || "Software Engineer"}
              </p>
              <p className="text-xs text-[#68739B] mt-1">
                {[email, phone, location].filter(Boolean).join(" · ") || "email@example.com · City, Country"}
              </p>
            </div>

            {summary && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-1.5">
                  Summary
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-[#111B55]">{summary}</p>
              </div>
            )}

            {skillChips.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-2">
                  Technical Skills
                </h3>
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-2">
                  Experience
                </h3>
                <div className="space-y-3">
                  {expList.map((e, idx) => (
                    <div key={idx}>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-bold">{e.role} — {e.company}</p>
                        <span className="text-xs text-[#68739B]">{e.period}</span>
                      </div>
                      <ul className="mt-1 list-disc pl-4 space-y-1 text-xs text-[#68739B]">
                        {(e.highlights || []).map((h, i) => (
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-2">
                  Key Projects
                </h3>
                <div className="space-y-2">
                  {projList.map((p, idx) => (
                    <div key={idx}>
                      <p className="text-xs sm:text-sm font-bold">{p.name} <span className="font-normal text-[#68739B]">({p.stack})</span></p>
                      <p className="text-xs text-[#68739B]">{p.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {eduList.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#68739B] mb-2">
                  Education
                </h3>
                {eduList.map((ed, idx) => (
                  <div key={idx} className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-bold">{ed.degree} — {ed.institution}</span>
                    <span className="text-[#68739B]">{ed.year} {ed.score ? `· ${ed.score}` : ""}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </PageWrapper>
  );
}

export default ResumeWorkbench;
