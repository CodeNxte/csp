export interface FeatureDetail {
  slug: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  workspaceHref: string;
  highlights: Array<{ title: string; detail: string }>;
  workflow: string[];
}

export const FEATURES_LIST: FeatureDetail[] = [
  {
    slug: "career-score",
    badge: "Telemetry",
    title: "CareerScore™ 4-Pillar Readiness Engine",
    subtitle: "Track your job readiness with an objective 0–100 diagnostic built on real test and resume scores.",
    description:
      "CareerScore combines verified Skill Engine assessments (50% weight) with your Resume ATS, Communication, and Aptitude scores (50% combined) to pinpoint your highest-leverage next step.",
    workspaceHref: "/career-score",
    highlights: [
      { title: "Transparent Weighted Formula", detail: "round(Skill × 0.5 + avg(ATS, Communication, Aptitude) × 0.5)" },
      { title: "Verified Strengths & Focus Areas", detail: "Automatic classification into Strong (70%+), Developing, and Priority Focus." },
      { title: "One-Click Pillar Actions", detail: "Jump straight from diagnostic cards into the exact practice drill that raises your score." },
    ],
    workflow: [
      "Complete baseline checks across Skill Engine, ATS Scanner, Aptitude, and Voice Practice.",
      "Review your 0–100 radial CareerScore and 4-pillar diagnostic breakdown.",
      "Follow the highest-leverage recommendation and recalculate anytime to measure growth.",
    ],
  },
  {
    slug: "skill-gap-analysis",
    badge: "Skill Engine",
    title: "Role Roadmaps, Skill Tests & Gap Analysis",
    subtitle: "Master must-have and recommended skills for 70+ real IT roles with structured stage assessments.",
    description:
      "Switch your target role inline to inspect core stages, take 30-mark topic assessments, pass 50-mark Final Exams, and sync verified skills back to your profile.",
    workspaceHref: "/skills",
    highlights: [
      { title: "70+ Real Role Blueprints", detail: "Built from structured IT role catalogs with essential, recommended, and core topics." },
      { title: "Timed 30-Mark & 50-Mark Exams", detail: "Server-graded MCQs with explanations and automated XP rewards." },
      { title: "Instant Gap Tracking", detail: "See passed skills vs missing role competencies in one view." },
    ],
    workflow: [
      "Choose your Target Role (e.g., Full Stack Developer, AI/ML Engineer, Data Analyst).",
      "Work through Stage 1–3 skill assessments with immediate explanation feedback.",
      "Attempt the 50-mark Final Exam to validate role readiness.",
    ],
  },
  {
    slug: "resume-builder",
    badge: "Resume & ATS",
    title: "Dual-Mode ATS Scanner & Resume Workbench",
    subtitle: "Parse PDF, DOCX, or TXT resumes, compare against any Job Description, and refine inside an A4 live builder.",
    description:
      "Inspect the exact plain text an ATS parser extracts, uncover missing keywords and impact gaps, save snapshots, and export clean PDF or DOCX documents.",
    workspaceHref: "/ats-check",
    highlights: [
      { title: "General & Role-Based JD Modes", detail: "Measure formatting, completeness, quantified metrics, and target JD alignment." },
      { title: "Interactive Resume Workbench", detail: "Edit summary, experience, projects, and education with live A4 preview." },
      { title: "Version Snapshots & Exports", detail: "Save snapshots, switch templates, and export PDF/DOCX/JSON anytime." },
    ],
    workflow: [
      "Upload a PDF/DOCX/TXT file (up to 10 MB) or pick a resume from your Resume Workbench.",
      "Run General ATS or Role-Based JD comparison to view matched and missing keywords.",
      "Apply targeted improvements and save a clean updated resume version.",
    ],
  },
  {
    slug: "mock-interview",
    badge: "Interview Studio",
    title: "AI Role Mock & Resume-Grounded Interviews",
    subtitle: "Practice technical and behavioral interviews with adaptive follow-ups and detailed evaluation rubrics.",
    description:
      "Rehearse timed 10-question mock interviews or open-ended resume interviews that adjust difficulty based on your answers and generate consolidated reports.",
    workspaceHref: "/studio",
    highlights: [
      { title: "Adaptive Difficulty Progression", detail: "Questions scale up or clarify based on per-turn technical and clarity scores." },
      { title: "Resume-Grounded Probing", detail: "Walks through your actual listed projects and tech stack with STAR prompts." },
      { title: "Consolidated Scorecards", detail: "Review overall, technical, communication, structure, and suggested model answers." },
    ],
    workflow: [
      "Choose Role Mock Interview, Resume-Grounded Room, or Question Bank practice.",
      "Answer spoken or typed turns while the interviewer tracks depth and clarity.",
      "Inspect your consolidated report, missing concepts, and next-session focus areas.",
    ],
  },
  {
    slug: "voice-practice",
    badge: "Communication",
    title: "Voice Practice, Vocabulary & Speed Drills",
    subtitle: "Build clear workplace fluency with real-time speaking scenarios, 10-level vocabulary, and pacing drills.",
    description:
      "Train clarity, grammar accuracy, and executive vocabulary across Speaking Mocks, Speed Drills, Vocabulary roadmaps, and open Live Speaking calls.",
    workspaceHref: "/voice",
    highlights: [
      { title: "Workplace Speaking Mocks", detail: "Practice standups, design reviews, and client updates under real time limits." },
      { title: "10-Level Vocabulary & Speed Drills", detail: "Progressive mastery with reserve pools and accuracy thresholds." },
      { title: "Grammar & Pacing Breakdown", detail: "Actionable grammar corrections and stronger professional alternatives." },
    ],
    workflow: [
      "Pick Speaking Mock, Vocabulary Roadmap, Speed Drill, or Live Conversation.",
      "Record with your microphone or practice typed/speech-synthesis prompts.",
      "Review fluency, clarity, grammar notes, and earn XP toward your streak.",
    ],
  },
  {
    slug: "career-mentor",
    badge: "AI Mentor",
    title: "Sphere AI Career Mentor",
    subtitle: "Always-on mentorship grounded in your CareerScore, skills, and target role—with human escalation.",
    description:
      "Ask Sphere for weekly study plans, project ideas, interview preparation checklists, or resume bullet feedback tailored to your live workspace telemetry.",
    workspaceHref: "/mentor",
    highlights: [
      { title: "Profile-Aware Coaching", detail: "Every reply reads your current CareerScore, streak, and target IT role." },
      { title: "Persistent Conversation History", detail: "Pick up career strategy threads seamlessly across study sessions." },
      { title: "Direct Support Escalation", detail: "Escalate complex questions directly to the CareerSphereAI mentor team." },
    ],
    workflow: [
      "Open AI Mentor from the sidebar or dashboard recommended card.",
      "Select a quick prompt or ask a custom question about your prep plan.",
      "Follow action links straight into the recommended module.",
    ],
  },
];

export function getFeatureBySlug(slug: string): FeatureDetail | undefined {
  return FEATURES_LIST.find((f) => f.slug === slug);
}
