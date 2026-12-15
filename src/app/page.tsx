import type { Metadata } from "next";
import LandingPage from "@/features/public/LandingPage/index";

export const metadata: Metadata = {
  title: "CareerSphere AI — Career Readiness Score, ATS Scanner & AI Mock Interviews",
  description:
    "Build measurable interview readiness with CareerSphere AI by CodeNxte Web & Software Solutions. Analyze PDF/DOCX resumes for ATS alignment, close skill gaps on roadmaps, and practice AI video interviews and pronunciation drills.",
  keywords: [
    "CareerSphere AI",
    "AI Career Readiness Score",
    "ATS Resume Scanner",
    "AI Mock Interviews",
    "Skill Engine Roadmaps",
    "Aptitude Tests",
    "Vocabulary and Speed Drill",
    "CodeNxte Web & Software Solutions",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "CareerSphere AI — Career Readiness Score, ATS Scanner & AI Mock Interviews",
    description:
      "Track your 0–100 CareerScore™, audit PDF/DOCX resumes with Dual-Mode ATS checks, close Skill Engine gaps, and rehearse AI Video Interviews.",
    url: "/",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "CareerSphere AI — Measurable Career Readiness Platform",
    description:
      "Unified CareerScore™ telemetry, ATS Resume Scanner, Skill Engine Roadmaps, AI Video Interviews, Speed Drills, and Sphere AI Mentor.",
    images: ["/Logo.png"],
  },
};

export default function Page() {
  return <LandingPage />;
}
