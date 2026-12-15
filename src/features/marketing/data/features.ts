export interface FeatureSpec {
  slug: string;
  name: string;
  badge: string;
  tagline: string;
  description: string;
  workspaceHref: string;
  highlights: Array<{ title: string; detail: string }>;
  metrics: Array<{ label: string; value: string }>;
  steps: string[];
}

export const FEATURES_LIST: FeatureSpec[] = [
  {
    slug: "career-score",
    name: "CareerScore™ Readiness Hub",
    badge: "4-Pillar Diagnostic",
    tagline: "Measure your real hiring readiness on a single 0–100 weighted scale.",
    description:
      "CareerScore™ combines 50% Skill Score with 50% Core Pillars (Resume ATS, Communication, and Aptitude) so you always know which exact action lifts your readiness fastest.",
    workspaceHref: "/career-score",
    highlights: [
      { title: "Weighted 4-Pillar Formula", detail: "50% Skill Engine + 16.7% Resume ATS + 16.7% Communication + 16.7% Aptitude." },
      { title: "Highest-Leverage Next Action", detail: "Automatically highlights the single pillar that yields the fastest score gain." },
      { title: "Verified Strengths & Focus Areas", detail: "Separates 70%+ strong pillars from priority gaps with 1-click Practice launchers." },
    ],
    metrics: [
      { label: "Pillar Signals", value: "4 Core Pillars" },
      { label: "Recalculation", value: "Instant Sync" },
      { label: "Shareable Proof", value: "Verified Card" },
    ],
    steps: [
      "Complete any baseline quiz, resume scan, or speaking drill.",
      "Review your 4-pillar diagnostic ring and highest-leverage recommendation.",
      "Launch targeted modules directly from the breakdown cards to climb toward 90+.",
    ],
  },
  {
    slug: "skill-gap-analysis",
    name: "Skill Engine & Roadmaps",
    badge: "50% CareerScore™ Weight",
    tagline: "Role-calibrated roadmaps with 30-mark topic quizzes and 50-mark mastery exams.",
    description:
      "Map your current stack against real industry roles, close verified skill gaps through structured learning stages, and unlock Bronze-to-Platinum mastery credentials.",
    workspaceHref: "/skills",
    highlights: [
      { title: "Inline Target Role Switcher", detail: "Switch between Full Stack, Frontend, Backend, AI/ML, or Data tracks anytime." },
      { title: "Sequential Unlock Milestones", detail: "Clear topic quizzes to progressively unlock advanced architecture stages." },
      { title: "Custom AI Skill Tracks", detail: "Generate a bespoke learning roadmap for any niche technology on demand." },
    ],
    metrics: [
      { label: "Exam Benchmarks", value: "30 & 50 Marks" },
      { label: "Role Tracks", value: "12+ Curated" },
      { label: "Credential Sync", value: "Automatic" },
    ],
    steps: [
      "Select your target role and inspect verified vs missing stack skills.",
      "Study curated topic notes and complete timed 30-mark quizzes.",
      "Pass the 50-mark mastery benchmark to lock in your Skill Score.",
    ],
  },
  {
    slug: "aptitude-sql",
    name: "Aptitude & SQL Practice",
    badge: "Timed Placement Prep",
    tagline: "Master Quantitative, Logical, Verbal, and SQL placement tests under real exam timing.",
    description:
      "Prepare for campus and technical screening rounds with calibrated topic drills, detailed step-by-step explanations, and instant CareerScore™ Aptitude pillar updates.",
    workspaceHref: "/aptitude",
    highlights: [
      { title: "4 Placement Domains", detail: "Quantitative, Logical Reasoning, Verbal Ability, and SQL Query drills." },
      { title: "Detailed Explanations", detail: "Every question includes formula breakdowns and shortcut strategies." },
      { title: "Accuracy & Pace Telemetry", detail: "Track speed per question alongside topic-level mastery bars." },
    ],
    metrics: [
      { label: "Core Domains", value: "4 Tracks" },
      { label: "Timed Drills", value: "Instant Score" },
      { label: "Pillar Weight", value: "16.7% CS" },
    ],
    steps: [
      "Pick Quantitative, Logical, Verbal, or SQL practice.",
      "Solve timed multiple-choice sets with real-time progress tracking.",
      "Review explanations and sync your highest score to CareerScore™.",
    ],
  },
  {
    slug: "resume-builder",
    name: "Dual-Mode ATS Scanner & Resume Builder",
    badge: "Recruiter-Ready Resumes",
    tagline: "Diagnose ATS keyword gaps and craft clean, structured A4 resumes in one workspace.",
    description:
      "Upload PDF/DOCX resumes for instant General or Role-Based JD diagnostics, inspect matched vs missing keywords, and polish your resume in our live A4 workbench.",
    workspaceHref: "/ats-check",
    highlights: [
      { title: "Dual-Mode Diagnostics", detail: "General formatting/impact audit plus Role-Based JD keyword matching." },
      { title: "Live A4 Resume Workbench", detail: "Edit summary, experience, projects, and skills with live pagination preview." },
      { title: "AI Content Studio", detail: "Generate tailored cover letters, LinkedIn headlines, and recruiter outreach." },
    ],
    metrics: [
      { label: "File Support", value: "PDF / DOCX / TXT" },
      { label: "Diagnostic Modes", value: "General + JD" },
      { label: "Pillar Weight", value: "16.7% CS" },
    ],
    steps: [
      "Upload your resume or paste a target job description.",
      "Inspect your ATS compatibility score and missing technical keywords.",
      "Apply fixes inside Resume Builder and re-scan to break 90%+.",
    ],
  },
  {
    slug: "mock-interview",
    name: "AI Interview Studio",
    badge: "15-Minute Adaptive Loops",
    tagline: "Practice behavioral, technical, resume deep-dive, and video interviews with structured rubrics.",
    description:
      "Simulate real hiring panels with timed 15-minute loops, camera/mic stage readiness, curated question banks, and collapsible per-question STAR feedback reports.",
    workspaceHref: "/studio",
    highlights: [
      { title: "Multi-Format Simulation", detail: "Mock Interview, Resume Deep-Dive, Live Video Stage, and Question Bank." },
      { title: "Objective Rubric Grading", detail: "Scored on Clarity, Technical Depth, and STAR Structure." },
      { title: "Collapsible Q&A Reports", detail: "Review turn-by-turn recommendations after every loop." },
    ],
    metrics: [
      { label: "Loop Length", value: "15 Minutes" },
      { label: "Rubric Axes", value: "3 Core Signals" },
      { label: "Pillar Sync", value: "Communication" },
    ],
    steps: [
      "Choose your target role, difficulty level, and simulation format.",
      "Answer adaptive prompts using structured STAR & architecture cues.",
      "Inspect your scored report and push your Communication pillar higher.",
    ],
  },
  {
    slug: "voice-practice",
    name: "Voice Practice Lab",
    badge: "Fluency & Articulation",
    tagline: "Build crisp, confident interview delivery with pacing, grammar, and 10-level drills.",
    description:
      "Train executive communication across timed speaking scenarios, live grammar checks, 10-level Vocabulary roadmaps, and progressive WPM Speed Drills.",
    workspaceHref: "/voice",
    highlights: [
      { title: "Timed Speaking Scenarios", detail: "Practice 2–5 minute recruiter pitches with live cadence tracking." },
      { title: "10-Level Vocabulary & Speed Tracks", detail: "Structured progressive levels from core articulation to boardroom polish." },
      { title: "Filler-Word & Grammar Telemetry", detail: "Keep pacing inside the optimal 130–150 WPM zone." },
    ],
    metrics: [
      { label: "Drill Tracks", value: "20 Progressive Levels" },
      { label: "Target Cadence", value: "130–150 WPM" },
      { label: "Pillar Sync", value: "Communication" },
    ],
    steps: [
      "Select a speaking scenario or progressive Vocabulary / Speed Drill level.",
      "Record your response with live waveform feedback.",
      "Review clarity, grammar, and pacing scores synced to your profile.",
    ],
  },
  {
    slug: "career-mentor",
    name: "Sphere AI Career Mentor",
    badge: "24/7 Profile-Grounded Co-Pilot",
    tagline: "Get personalized study sprints, resume critiques, and interview prep tailored to your exact telemetry.",
    description:
      "Sphere AI reads your live CareerScore™ pillars, target role, and skill inventory to craft concrete weekly plans instead of generic career advice.",
    workspaceHref: "/mentor",
    highlights: [
      { title: "Live Telemetry Grounding", detail: "Knows your target role, ATS score, and lowest-scoring CareerScore™ pillar." },
      { title: "1-Click Sprint Prompts", detail: "Launch 7-day study sprints, ATS reviews, or interview warm-ups instantly." },
      { title: "Direct Workspace Launchers", detail: "Jump straight from mentor advice into the matching practice tool." },
    ],
    metrics: [
      { label: "Availability", value: "24/7 Co-Pilot" },
      { label: "Context Sync", value: "Live Profile" },
      { label: "Support Path", value: "Human Escalation" },
    ],
    steps: [
      "Open Sphere AI Mentor from any workspace screen.",
      "Tap a quick sprint prompt or ask a role-specific career question.",
      "Execute recommended modules and watch your CareerScore™ climb.",
    ],
  },
];

export function getFeatureBySlug(slug: string): FeatureSpec | undefined {
  return FEATURES_LIST.find((f) => f.slug === slug);
}
