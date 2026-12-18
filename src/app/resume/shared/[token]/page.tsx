import React from "react";
import Link from "next/link";
import { ArrowLeft, Briefcase, FileText, GraduationCap, Layers, Mail, MapPin, Phone, Globe } from "lucide-react";
import { prisma } from "@/lib/db";
import { normalizeResumeContent } from "@/features/builds/ResumeBuilder/contentModel";

export const dynamic = "force-dynamic";

export default async function SharedResumePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const resume = await prisma.resume
    .findFirst({ where: { shareToken: token, published: true } })
    .catch(() => null);

  if (!resume) {
    return (
      <div className="min-h-screen bg-[#F5F6FF] py-12 px-4">
        <div className="mx-auto max-w-2xl space-y-6">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#3185F6] hover:underline">
            <ArrowLeft className="h-4 w-4" />
            <span>CareerSphereAI</span>
          </Link>
          <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-8 shadow-soft space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-[#111B55]">Shared Resume Unavailable</h1>
                <p className="text-xs text-[#68739B]">This link may have expired or is no longer published.</p>
              </div>
            </div>
            <Link
              href="/resume"
              className="inline-flex items-center rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white"
            >
              Open Resume Builder
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const content = normalizeResumeContent(resume.content);
  const pi = content.personalInfo || {};

  return (
    <div className="min-h-screen bg-[#F5F6FF] py-8 px-4">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#3185F6] hover:underline">
            <ArrowLeft className="h-4 w-4" />
            <span>CareerSphereAI</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white border border-[#E1E5F5] px-3 py-1 text-xs font-semibold text-[#68739B]">
              Template: {resume.template || "modern"}
            </span>
            <Link
              href="/resume"
              className="inline-flex items-center rounded-full bg-brand-gradient px-4 py-2 text-xs font-semibold text-white"
            >
              Build Your Resume
            </Link>
          </div>
        </div>

        <article className="rounded-[24px] border border-[#E1E5F5] bg-white p-8 sm:p-10 shadow-soft space-y-6">
          <header className="border-b border-[#E1E5F5] pb-5 space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111B55]">
              {pi.fullName || resume.title || "Candidate Resume"}
            </h1>
            {pi.headline && <p className="text-sm font-semibold text-[#4361EE]">{pi.headline}</p>}
            <div className="flex flex-wrap gap-3 text-xs text-[#68739B] pt-1">
              {pi.email && (
                <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> {pi.email}</span>
              )}
              {pi.phone && (
                <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" /> {pi.phone}</span>
              )}
              {pi.location && (
                <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {pi.location}</span>
              )}
              {pi.linkedin && (
                <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> {pi.linkedin}</span>
              )}
              {pi.github && (
                <span className="inline-flex items-center gap-1"><Globe className="h-3.5 w-3.5" /> {pi.github}</span>
              )}
            </div>
          </header>

          {content.summary && (
            <section className="space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#68739B]">Professional Summary</h2>
              <p className="text-sm text-[#111B55] leading-relaxed">{content.summary}</p>
            </section>
          )}

          {(content.skills?.length ?? 0) > 0 && (
            <section className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#68739B]">Technical Skills</h2>
              <div className="flex flex-wrap gap-1.5">
                {content.skills!.map((sk) => (
                  <span key={sk} className="rounded-lg bg-[#F5F6FF] border border-[#E1E5F5] px-2.5 py-1 text-xs font-semibold text-[#111B55]">
                    {sk}
                  </span>
                ))}
              </div>
            </section>
          )}

          {(content.experience?.length ?? 0) > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#68739B] flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" /> Experience
              </h2>
              <div className="space-y-4">
                {content.experience!.map((exp, idx) => (
                  <div key={exp.id || idx} className="space-y-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="text-sm font-bold text-[#111B55]">
                        {exp.role} <span className="font-semibold text-[#4361EE]">· {exp.company}</span>
                      </p>
                      <span className="text-xs text-[#68739B]">
                        {[exp.startDate, exp.current ? "Present" : exp.endDate].filter(Boolean).join(" – ")}
                      </span>
                    </div>
                    {exp.bullets?.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1 text-xs text-[#111B55]/85">
                        {exp.bullets.map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {(content.projects?.length ?? 0) > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#68739B] flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" /> Projects
              </h2>
              <div className="space-y-3">
                {content.projects!.map((proj, idx) => (
                  <div key={proj.id || idx} className="space-y-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="text-sm font-bold text-[#111B55]">{proj.name}</p>
                      {proj.techStack?.length ? (
                        <span className="text-xs text-[#4361EE] font-medium">{proj.techStack.join(", ")}</span>
                      ) : null}
                    </div>
                    {proj.bullets?.length > 0 && (
                      <ul className="list-disc pl-5 space-y-1 text-xs text-[#111B55]/85">
                        {proj.bullets.map((b, bi) => (
                          <li key={bi}>{b}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {(content.education?.length ?? 0) > 0 && (
            <section className="space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#68739B] flex items-center gap-1.5">
                <GraduationCap className="h-3.5 w-3.5" /> Education
              </h2>
              <div className="space-y-2">
                {content.education!.map((edu, idx) => (
                  <div key={edu.id || idx} className="flex flex-wrap justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-[#111B55]">{edu.degree}</p>
                      <p className="text-[#68739B]">{edu.institution}</p>
                    </div>
                    <span className="text-[#68739B]">{[edu.year, edu.gpa ? `GPA: ${edu.gpa}` : ""].filter(Boolean).join(" · ")}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>
      </div>
    </div>
  );
}
