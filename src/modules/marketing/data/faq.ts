/**
 * Knowledge Base & Product FAQ entries for `/faq` (Getting Started, AI & Scoring,
 * ATS & Interviews, Privacy & Data). Billing, invoice, and refund questions live
 * exclusively on `/pricing` (`pricingData.ts`) so there is zero cross-page duplication.
 */

export type FaqCategory =
  | "Getting Started"
  | "AI & Scoring"
  | "ATS & Interviews"
  | "Privacy & Data";

export interface FaqItem {
  id?: string;
  q: string;
  a: string;
  question?: string;
  answer?: string;
  category?: FaqCategory;
}

export type FAQItem = FaqItem;

export const PRODUCT_FAQS: FaqItem[] = [
  {
    category: "Getting Started",
    q: "What modules are included in the CareerSphere AI workspace?",
    a: "CareerSphere AI unites six integrated tools inside one profile: the Career Score Engine, Skill Engine & Roadmaps, ATS Resume Scanner, AI Video & Resume Interviews, Vocabulary & Speed Drill pronunciation practice, and Sphere AI Career Mentor (plus AI Content Studio for resume bullets and cover letters).",
  },
  {
    category: "Getting Started",
    q: "Do I need prior industry experience to begin using CareerSphere AI?",
    a: "No. Final-year students, freshers, career switchers, and working engineers can start immediately on Stage 1 roadmaps, Basic Quantitative and Logical aptitude tests, and foundational interview practice without prior work history.",
  },
  {
    category: "Getting Started",
    q: "Can I use individual tools without finishing every onboarding step?",
    a: "Yes. Once your OTP-verified account is active, every module—ATS Resume Scanner, Skill Engine, Aptitude Prep, Interview Studio, Voice Practice, and Sphere AI Mentor—opens immediately in any order.",
  },
  {
    category: "AI & Scoring",
    q: "How does CareerScore™ calculate my 0–100 readiness index?",
    a: "CareerScore™ uses a transparent weighted formula on PostgreSQL records: 50% comes from your Skill Engine assessments and 50-mark Final Exams, while the remaining 50% evenly averages your highest Resume ATS, Communication Voice, and Aptitude scores.",
  },
  {
    category: "AI & Scoring",
    q: "How do Skill Engine roadmaps differ from Aptitude Prep tests?",
    a: "Skill Engine builds target-role technology roadmaps across 10 career tracks with 30-mark topic quizzes, 50-mark Final Exams, and ranked skill gap analysis. Aptitude Prep focuses on timed Quantitative, Logical Reasoning, and Verbal Ability rounds across Basic, Intermediate, and Advanced tiers.",
  },
  {
    category: "AI & Scoring",
    q: "How does Sphere AI Career Mentor personalize weekly prep guidance?",
    a: "Sphere reads your target role catalog track, saved skill gaps, ATS diagnostics, and interview transcripts so every recommendation prioritizes measurable weaknesses rather than generic study checklists—and supports direct human escalation to CodeNxte support inside chat.",
  },
  {
    category: "ATS & Interviews",
    q: "Which resume file formats and sizes are supported by the ATS Scanner?",
    a: "The ATS Resume Scanner and Resume Interview importer accept PDF, DOCX, and TXT uploads up to 10 MB. You can inspect the exact raw extracted text before running a General structural audit or a Role-Based Job Description match check.",
  },
  {
    category: "ATS & Interviews",
    q: "How do the 15-minute AI Video & Resume Interview loops work?",
    a: "You select either a Role-Based Mock Interview or a Resume-Grounded Video Room anchored to your uploaded CV. Questions follow structured timing with live browser transcription, adaptive follow-ups, and per-answer technical and clarity rubrics saved in Reports.",
  },
  {
    category: "ATS & Interviews",
    q: "What happens inside the 2–5 minute Vocabulary & Speed Drill sessions?",
    a: "Vocabulary roadmaps pair leveled technical and business terms with Gemini TTS audio playback and microphone phonetic scoring, while timed Speed Drills measure speaking WPM cadence, rhythm, and articulation clarity under real interview pacing.",
  },
  {
    category: "Privacy & Data",
    q: "How does CodeNxte Web & Software Solutions protect candidate data?",
    a: "Passwords are stored hashed with bcrypt, browser sessions use httpOnly JWT cookies with refresh token rotation, and account registrations require email OTP verification. Uploaded resumes, transcripts, and test attempts stay strictly scoped to your account and are never sold.",
  },
  {
    category: "Privacy & Data",
    q: "Can I export my profile data or delete my account permanently?",
    a: "Yes. You can export your structured profile JSON anytime inside workspace Settings or initiate verified permanent account deletion by contacting support@careersphere.ai from your registered address.",
  },
  {
    category: "Privacy & Data",
    q: "Are scores on CareerSphere AI ever based on synthetic or pre-filled mock numbers?",
    a: "Never inside your workspace. Every score shown after sign-in—ATS compatibility, Skill Engine progress, timed test accuracy, and CareerScore™—is computed directly from your own real saved assessments.",
  },
];
