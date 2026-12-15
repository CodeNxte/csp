/**
 * The seven live product feature pages.
 *
 * Every entry reflects actual functionality shipped in CareerSphereAI
 * (careersphereai.codenxte.com) with zero Coming Soon placeholders or
 * unverified claims.
 */

export interface FeatureFaq {
  q: string;
  a: string;
}

export interface FeatureStep {
  title: string;
  desc: string;
}

export interface FeatureCapability {
  title: string;
  desc: string;
  available: boolean;
}

export interface FeaturePageData {
  /** URL segment under /features. */
  slug: string;
  title: string;
  meta: { title: string; description: string };
  hero: {
    eyebrow: string;
    lead: string;
    highlight: string;
    description: string;
  };
  /** Deep link into the app (post-login workspace route). */
  appHref?: string;
  appLabel?: string;
  status: "live" | "coming-soon";
  overview: { title: string; description: string };
  capabilities: FeatureCapability[];
  benefits: { title: string; desc: string }[];
  workflow: FeatureStep[];
  faqs: FeatureFaq[];
  /** Slugs of other feature pages to cross-link. */
  related: string[];
}

export const FEATURE_PAGES: FeaturePageData[] = [
  {
    slug: "resume-builder",
    title: "ATS Resume Scanner",
    meta: {
      title: "ATS Resume Scanner - Dual-Mode Resume Check | CareerSphereAI",
      description:
        "Upload your PDF, DOCX, or TXT resume (up to 10 MB) for General and Role-Based ATS checks, extracted-text inspection, keyword alignment, and scan history.",
    },
    hero: {
      eyebrow: "ATS Resume Scanner",
      lead: "Check how your resume",
      highlight: "reads to an ATS before you apply",
      description:
        "Upload a PDF, DOCX, or TXT resume to run General ATS structure checks or Role-Based scans tailored to a target role, experience level, and pasted job description.",
    },
    appHref: "/ats-check",
    appLabel: "Open ATS Scanner",
    status: "live",
    overview: {
      title: "Dual-mode ATS scanning with full text inspection",
      description:
        "The ATS Resume Scanner (/ats-check) inspects uploaded PDF, DOCX, and TXT resumes up to 10 MB. You can preview the raw extracted text to verify parsing accuracy, run a General ATS Check for formatting and section health, or run a Role-Based Check against a target role and job description—then pair it with AI Content Studio (/content) to refine bullet points and cover letters.",
    },
    capabilities: [
      {
        title: "General ATS check",
        desc: "Evaluate section completeness, readability, formatting structure, and baseline ATS score.",
        available: true,
      },
      {
        title: "Role-based JD matching",
        desc: "Compare your resume against a target role, experience level, company, and pasted job description.",
        available: true,
      },
      {
        title: "Extracted-text preview",
        desc: "Inspect the exact text parsed from your PDF, DOCX, or TXT file before relying on it.",
        available: true,
      },
      {
        title: "Multi-format upload (PDF, DOCX, TXT)",
        desc: "Upload files up to 10 MB or select from previously saved resumes in your account.",
        available: true,
      },
      {
        title: "Scan history & tracking",
        desc: "Review past General and Role-Based ATS reports side by side and feed your best score into CareerScore™.",
        available: true,
      },
      {
        title: "AI Content Studio companion",
        desc: "Generate metric-focused resume bullets, technical cover letters, and skill summaries in AI Content Studio.",
        available: true,
      },
    ],
    benefits: [
      { title: "See what parsers actually extract", desc: "The extracted-text preview surfaces layout or encoding issues before applications go out." },
      { title: "Tailor to specific job descriptions", desc: "Role-based scans highlight missing role keywords and competency gaps clearly." },
      { title: "Feeds your CareerScore™ directly", desc: "Your highest ATS resume score contributes directly to your overall readiness score." },
      { title: "Fast turnaround with AI Content Studio", desc: "Turn feedback into stronger bullet points and tailored cover letters inside the same workspace." },
    ],
    workflow: [
      { title: "Upload your resume", desc: "Choose a PDF, DOCX, or TXT file (up to 10 MB) or pick a saved resume." },
      { title: "Preview parsed text", desc: "Inspect the extracted text to ensure headings and sections read cleanly." },
      { title: "Run General or Role-Based scan", desc: "Get a 0–100 ATS score with section feedback and keyword gap analysis." },
      { title: "Refine & re-scan", desc: "Update your bullets (or draft new ones in AI Content Studio) and verify your improved score." },
    ],
    faqs: [
      {
        q: "Which resume file formats are supported?",
        a: "The ATS Resume Scanner supports PDF, DOCX, and TXT files up to 10 MB. For scanned image PDFs, our document worker recovers text where possible.",
      },
      {
        q: "What is the difference between General and Role-Based ATS checks?",
        a: "General ATS checks evaluate overall resume structure, clarity, and baseline parsing quality. Role-Based checks evaluate alignment against a specific target role, experience level, and optional job description.",
      },
      {
        q: "Does my ATS score update my CareerScore™?",
        a: "Yes. Your highest ATS resume score feeds into the Resume pillar of your CareerScore™.",
      },
    ],
    related: ["career-score", "mock-interview", "skill-gap-analysis"],
  },
  {
    slug: "mock-interview",
    title: "AI Video & Resume Interviews",
    meta: {
      title: "AI Video & Resume Interviews - Interview Studio | CareerSphereAI",
      description:
        "Practice role-based mock interviews and resume-grounded video interviews with audio/video interaction, follow-ups, question bank practice, and consolidated evaluation reports.",
    },
    hero: {
      eyebrow: "AI Interview Studio",
      lead: "Rehearse video and resume",
      highlight: "interviews before they count",
      description:
        "Run structured mock interviews by role or upload your resume for a tailored video/audio interview grounded in your actual projects, skills, and claims.",
    },
    appHref: "/studio",
    appLabel: "Open Interview Studio",
    status: "live",
    overview: {
      title: "Mock loops, resume interviews, and a structured question bank",
      description:
        "Interview Studio (/studio) brings together four workspaces: Mock Interviews matched to your target role, Resume Interviews that parse your uploaded resume to ask project- and claim-specific questions, a searchable Question Bank, and detailed Session Reports with per-answer AI feedback.",
    },
    capabilities: [
      {
        title: "AI Video & Audio Mock Interviews",
        desc: "Role-matched technical, behavioral, and HR interview rounds with live mic and camera support.",
        available: true,
      },
      {
        title: "Resume-grounded interviews",
        desc: "Upload your resume so the AI interviewer quizzes you on your specific skills, projects, and metrics.",
        available: true,
      },
      {
        title: "Searchable Question Bank",
        desc: "Browse curated technical and behavioral questions filtered by role, topic, and difficulty.",
        available: true,
      },
      {
        title: "Per-answer AI evaluation",
        desc: "Receive constructive scoring and improvement pointers on every answer in the session.",
        available: true,
      },
      {
        title: "Consolidated interview reports",
        desc: "Review strengths, weak areas, and transcript-backed feedback after every completed interview.",
        available: true,
      },
      {
        title: "Session history tracking",
        desc: "Compare past interview reports over time to measure communication and technical growth.",
        available: true,
      },
    ],
    benefits: [
      { title: "Prepare for questions about your own resume", desc: "Resume Interviews challenge the specific projects and technologies listed on your CV." },
      { title: "Honest, structured scoring", desc: "Answers are evaluated against clear technical and communication criteria rather than generic praise." },
      { title: "Practice anytime on your schedule", desc: "Start a mock loop whenever you are ready, without scheduling a peer." },
      { title: "Track improvement across attempts", desc: "Every completed session is saved in Interview Reports for review." },
    ],
    workflow: [
      { title: "Pick Mock or Resume Interview", desc: "Select a role-based mock loop or upload your resume for a custom video interview." },
      { title: "Check mic & camera", desc: "Grant browser audio/video access and start the interactive interview room." },
      { title: "Answer questions & follow-ups", desc: "Respond naturally as the AI adapts questions to your profile and answers." },
      { title: "Review your report", desc: "Read your consolidated report and per-question feedback, then retry weak areas." },
    ],
    faqs: [
      {
        q: "How many mock interviews are included per plan?",
        a: "Free includes 3 interviews per month, Starter includes 10 per month, and Pro / Pro Annual include unlimited interviews.",
      },
      {
        q: "How does Resume Interview work?",
        a: "You upload your resume (PDF, DOCX, or TXT), review the extracted skills and project highlights, and the AI conducts a video/audio interview specifically tailored to your background.",
      },
      {
        q: "Do I need a camera and microphone?",
        a: "A microphone is required for live audio/video sessions, and a camera enables the full video interview room experience.",
      },
    ],
    related: ["voice-practice", "resume-builder", "career-score"],
  },
  {
    slug: "skill-gap-analysis",
    title: "Skill Engine Roadmaps",
    meta: {
      title: "Skill Engine Roadmaps & Gap Analysis | CareerSphereAI",
      description:
        "Benchmark your skills with 30-mark skill tests and 50-mark Final Exams, analyze gaps against target roles, and progress through multi-stage Skill Engine roadmaps.",
    },
    hero: {
      eyebrow: "Skill Engine Roadmaps",
      lead: "Stop guessing what to study.",
      highlight: "Follow a verified skill roadmap",
      description:
        "Benchmark your profile skills against your target role, unlock multi-stage Skill Engine roadmaps with 30-mark topic tests and 50-mark Final Exams, and close prioritized gaps.",
    },
    appHref: "/skills",
    appLabel: "Open Skill Engine",
    status: "live",
    overview: {
      title: "Multi-stage assessments and target-role roadmaps",
      description:
        "Skill Engine (/skills) connects your profile skills with the platform's Role Catalog. Stage 1 builds a baseline roadmap from your current skills—classified into must-have, good-to-have, and core topics—with 30-mark assessments and a 50-mark Final Exam. Completing stages unlocks advanced stages while Gap Analysis and Target Role Practice keep you focused.",
    },
    capabilities: [
      {
        title: "Profile-grounded Stage 1 roadmap",
        desc: "Builds your starting assessment track directly from your selected target role and profile skills.",
        available: true,
      },
      {
        title: "30-mark skill tests & 50-mark final exams",
        desc: "Prove mastery topic by topic (30 marks each) before unlocking the 50-mark stage Final Exam.",
        available: true,
      },
      {
        title: "Role catalog gap analysis",
        desc: "Compares your verified skills against mustHave, goodToHave, and coreTopics for your target role.",
        available: true,
      },
      {
        title: "Custom stage builder",
        desc: "Create follow-up stages (STG-02+) around new skills once you complete your active stage.",
        available: true,
      },
      {
        title: "Target-role practice mode",
        desc: "Drill role topics interactively without affecting your official roadmap test history.",
        available: true,
      },
      {
        title: "Direct CareerScore™ sync",
        desc: "Your completed skill assessments power the 50%-weighted Skill pillar of CareerScore™.",
        available: true,
      },
    ],
    benefits: [
      { title: "Structured priorities", desc: "Focus on must-have and core topics for your chosen role instead of random tutorials." },
      { title: "Verifiable skill progression", desc: "Move skills from untested to verified through timed assessments and Final Exams." },
      { title: "Adapts when your goals change", desc: "Update your target role in Settings or Skill Engine and your gap analysis recalculates." },
      { title: "Full attempt ledger", desc: "Inspect every completed assessment and score breakdown in Test History." },
    ],
    workflow: [
      { title: "Choose your target role", desc: "Pick your target role and starting skills inside Skill Engine or Profile Settings." },
      { title: "Take 30-mark skill tests", desc: "Complete timed topic assessments across your active roadmap stage." },
      { title: "Pass the 50-mark Final Exam", desc: "Unlock and complete the stage final assessment to validate overall stage mastery." },
      { title: "Review gaps & advance", desc: "Check Gap Analysis for missing role skills and generate your next roadmap stage." },
    ],
    faqs: [
      {
        q: "How are Skill Engine stages structured?",
        a: "Stage 1 starts from your profile skills and target role. Each topic test is scored out of 30 marks; once stage tests are completed, the 50-mark Final Exam unlocks before you advance to Stage 2+.",
      },
      {
        q: "Does Skill Engine cover technical topics like SQL, React, or Python?",
        a: "Yes. The Skill Catalog and Role Catalog cover full-stack, backend, frontend, data, cloud, cybersecurity, and database skills including SQL, Python, Java, React, Node.js, and more.",
      },
      {
        q: "How does Skill Engine affect my CareerScore™?",
        a: "Skill Score accounts for 50% of your CareerScore™ calculation, making verified skill tests the single largest driver of your readiness score.",
      },
    ],
    related: ["career-score", "career-mentor", "aptitude-sql"],
  },
  {
    slug: "career-score",
    title: "CareerScore™ Tracking",
    meta: {
      title: "CareerScore™ - 4-Pillar Job Readiness Tracking | CareerSphereAI",
      description:
        "Track your 0–100 CareerScore™ built from Skill Score (50%) and Resume ATS, Communication, and Aptitude pillars (50% combined), with weekly trends and strengths/weaknesses.",
    },
    hero: {
      eyebrow: "CareerScore™ Tracking",
      lead: "One transparent score for",
      highlight: "how ready you really are",
      description:
        "CareerScore™ combines your Skill Engine performance (50% weight) with your ATS Resume Score, Communication Score, and Aptitude Score (50% combined weight) into one live 0–100 readiness tracker.",
    },
    appHref: "/career-score",
    appLabel: "View My CareerScore",
    status: "live",
    overview: {
      title: "Four measurable pillars, zero guesswork",
      description:
        "Instead of a black-box number, CareerScore™ (/career-score) uses a transparent 50% / 50% weighting: half from your verified Skill Score and half from the average of your Resume ATS Score, Voice Communication Score, and Aptitude Score. You can see every pillar score, weekly history, strengths, weaknesses, and generate a shareable Career Card.",
    },
    capabilities: [
      {
        title: "4-pillar readiness formula",
        desc: "50% Skill Score + 50% averaged across Resume ATS, Communication, and Aptitude.",
        available: true,
      },
      {
        title: "Strengths & weaknesses breakdown",
        desc: "Automatically surfaces your strongest pillars and the lowest-scoring areas to tackle next.",
        available: true,
      },
      {
        title: "Weekly trend history",
        desc: "Track how your readiness changes over time as you complete scans, tests, and drills.",
        available: true,
      },
      {
        title: "Direct action links",
        desc: "Jump directly from a weak pillar to the ATS Scanner, Skill Engine, Aptitude Prep, or Voice Studio.",
        available: true,
      },
      {
        title: "Shareable Career Card",
        desc: "Generate a verified readiness snapshot link to share with mentors or recruiters.",
        available: true,
      },
      {
        title: "XP, streaks & leaderboard integration",
        desc: "Pair your CareerScore with daily challenges, XP levels, and peer leaderboard rank.",
        available: true,
      },
    ],
    benefits: [
      { title: "Clear math, not vague scores", desc: "You always know which pillar raised or lowered your CareerScore™." },
      { title: "Unified dashboard tracking", desc: "All core modules roll up into one view on your Dashboard and CareerScore page." },
      { title: "Actionable next steps", desc: "Focus effort on the pillar that moves your overall readiness fastest." },
      { title: "Shareable progress proof", desc: "Share your current CareerScore snapshot via your public share link." },
    ],
    workflow: [
      { title: "Establish your baseline", desc: "Scan your resume, take an aptitude test, and start a Skill Engine stage." },
      { title: "See your 4-pillar score", desc: "Review Skill, Resume, Communication, and Aptitude scores side by side." },
      { title: "Target your weakest pillar", desc: "Use the prioritized breakdown to practice the lowest-scoring area." },
      { title: "Re-test & track trends", desc: "Watch your weekly history update as new attempts are recorded." },
    ],
    faqs: [
      {
        q: "How is CareerScore™ calculated?",
        a: "Skill Score carries 50% weight. The remaining 50% is the even average of your best Resume ATS score, Voice Communication score, and Aptitude score.",
      },
      {
        q: "When does my CareerScore™ update?",
        a: "It updates automatically whenever you complete an ATS scan, Skill Engine test, Aptitude test, or evaluated Voice Speaking session.",
      },
      {
        q: "Can I share my CareerScore™?",
        a: "Yes. You can open the Share Card modal from the CareerScore page to copy or share your readiness snapshot.",
      },
    ],
    related: ["skill-gap-analysis", "resume-builder", "mock-interview"],
  },
  {
    slug: "voice-practice",
    title: "Vocabulary & Speed Drill Pronunciation Practice",
    meta: {
      title: "Voice, Vocabulary & Speed Drill Pronunciation Practice | CareerSphereAI",
      description:
        "Improve spoken English, pronunciation, pacing, and interview delivery with Gemini Live speaking sessions, Speaking Mock scenarios, Vocabulary roadmaps, and Speed Drills.",
    },
    hero: {
      eyebrow: "Voice & Pronunciation Studio",
      lead: "Build clear speech with",
      highlight: "Vocabulary & Speed Drills",
      description:
        "Combine real-time Gemini Live English conversations and Speaking Mock scenarios with structured Vocabulary roadmaps, Speed Drill pronunciation practice, and phonetic matching feedback.",
    },
    appHref: "/voice",
    appLabel: "Open Voice Practice",
    status: "live",
    overview: {
      title: "Five integrated speaking and pronunciation modes",
      description:
        "Voice Practice (/voice) pairs live AI conversation with structured pronunciation training: Speaking Mock scenarios, Live Speaking powered by Gemini Live WebSocket audio, a multi-level Speed Drill roadmap for pacing and articulation, a leveled Vocabulary roadmap with listen-and-record Pronunciation Practice, plus Voice Analytics and Session History.",
    },
    capabilities: [
      {
        title: "Speed Drill pronunciation roadmap",
        desc: "Level-by-level speaking speed and articulation drills that unlock progressively as you practice.",
        available: true,
      },
      {
        title: "Vocabulary roadmap & word practice",
        desc: "Learn workplace and technical vocabulary with definitions, audio playback, and pronunciation checks.",
        available: true,
      },
      {
        title: "Phonetic pronunciation feedback",
        desc: "Hear reference audio via Gemini TTS, record your own voice, and get pronunciation accuracy scoring.",
        available: true,
      },
      {
        title: "Live Speaking (Gemini Live)",
        desc: "Hold real-time English voice conversations with live transcript capture and delivery evaluation.",
        available: true,
      },
      {
        title: "Speaking Mock scenarios",
        desc: "Practice structured 3-minute speaking prompts scored for fluency, clarity, and grammar.",
        available: true,
      },
      {
        title: "Voice analytics & history",
        desc: "Review past sessions, transcripts, difficult words, and communication score trends.",
        available: true,
      },
    ],
    benefits: [
      { title: "Practice difficult words in isolation", desc: "Pronunciation Practice lets you hear a word first, then record your attempt safely." },
      { title: "Improve pacing and fluency", desc: "Speed Drills and Speaking Mocks train smooth delivery under realistic time constraints." },
      { title: "Built for non-native & everyday clarity", desc: "Phonetic matching evaluates English clarity constructively without harsh accent penalties." },
      { title: "Feeds your Communication pillar", desc: "Evaluated speaking sessions contribute directly to your CareerScore™ Communication score." },
    ],
    workflow: [
      { title: "Choose a practice mode", desc: "Open Speed Drill, Vocabulary, Speaking Mock, or Live Speaking in Voice Practice." },
      { title: "Listen & speak aloud", desc: "Play reference pronunciation or converse live through your browser microphone." },
      { title: "Inspect transcript & scores", desc: "Review grammar notes, difficult words, and pronunciation accuracy." },
      { title: "Unlock next levels", desc: "Complete Vocabulary and Speed Drill levels sequentially and track gains in Analytics." },
    ],
    faqs: [
      {
        q: "What is included in Vocabulary & Speed Drill practice?",
        a: "Vocabulary provides leveled word sets with definitions, reference audio, and voice pronunciation scoring. Speed Drill provides leveled phrases and sentences to train speaking clarity and rhythm.",
      },
      {
        q: "How does Live Speaking work?",
        a: "Live Speaking connects through a secure same-origin relay to Google Gemini Live for real-time English voice dialogue and post-session feedback.",
      },
      {
        q: "Which plans include Voice Practice?",
        a: "Free includes 1 live speaking session to try the studio, Starter includes 10 sessions per month, and Pro / Pro Annual unlock unlimited voice, vocabulary, and speed drill practice.",
      },
    ],
    related: ["mock-interview", "career-mentor", "career-score"],
  },
  {
    slug: "aptitude-sql",
    title: "Aptitude Tests",
    meta: {
      title: "Aptitude Tests - Quantitative, Logical & Verbal Prep | CareerSphereAI",
      description:
        "Practice timed Quantitative Aptitude, Logical Reasoning, and Verbal Ability tests across Basic, Intermediate, and Advanced levels with topic analytics and attempt history.",
    },
    hero: {
      eyebrow: "Aptitude Tests",
      lead: "Sharpen reasoning with",
      highlight: "timed aptitude drills",
      description:
        "Train Quantitative Aptitude, Logical Reasoning, and Verbal Ability across Basic, Intermediate, and Advanced difficulty tiers with real timers, topic selectors, and detailed analytics.",
    },
    appHref: "/aptitude",
    appLabel: "Open Aptitude Prep",
    status: "live",
    overview: {
      title: "Focused reasoning practice for placement and screening tests",
      description:
        "Aptitude Prep (/aptitude) organizes curated question banks into Quantitative Aptitude, Logical Reasoning, and Verbal Ability. Practice by individual topic or mixed timed tests across Basic, Intermediate, and Advanced levels, review worked results, and track accuracy over time in Analytics and History.",
    },
    capabilities: [
      {
        title: "Quantitative Aptitude",
        desc: "Number systems, percentages, time & work, ratios, and core placement math topics.",
        available: true,
      },
      {
        title: "Logical Reasoning",
        desc: "Series completion, analogies, classification, patterns, and analytical deduction.",
        available: true,
      },
      {
        title: "Verbal Ability",
        desc: "Vocabulary, synonyms & antonyms, grammar, and comprehension drills.",
        available: true,
      },
      {
        title: "Difficulty tiers",
        desc: "Choose Basic, Intermediate, or Advanced levels matched to your preparation stage.",
        available: true,
      },
      {
        title: "Topic-level & timed tests",
        desc: "Run focused single-topic drills or full timed assessments with instant scorecards.",
        available: true,
      },
      {
        title: "Attempt history & analytics",
        desc: "Spot weak categories and monitor accuracy trends—feeding directly into CareerScore™.",
        available: true,
      },
    ],
    benefits: [
      { title: "Practice under real timers", desc: "Build speed and accuracy together so screening tests feel manageable." },
      { title: "Pinpoint weak categories", desc: "Analytics show whether quantitative, logical, or verbal questions need more reps." },
      { title: "Flexible topic selection", desc: "Target a single subtopic or take a mixed drill in seconds." },
      { title: "Feeds your Aptitude pillar", desc: "Completed tests update your Aptitude Score inside CareerScore™." },
    ],
    workflow: [
      { title: "Select category & topic", desc: "Choose Quantitative Aptitude, Logical Reasoning, or Verbal Ability—and pick a topic." },
      { title: "Pick difficulty & length", desc: "Select Basic, Intermediate, or Advanced difficulty before starting the timer." },
      { title: "Complete the timed test", desc: "Answer question by question and submit to see your accuracy and solutions." },
      { title: "Track improvement", desc: "Review History and Analytics, then re-test weak topics." },
    ],
    faqs: [
      {
        q: "Which subjects are covered in Aptitude Tests?",
        a: "Aptitude Tests cover Quantitative Aptitude, Logical Reasoning, and Verbal Ability across Basic, Intermediate, and Advanced levels. Technical subjects such as SQL are practiced in Skill Engine (/skills).",
      },
      {
        q: "Are aptitude tests timed?",
        a: "Yes. Timed tests track completion time and accuracy per attempt so you can build exam pacing.",
      },
      {
        q: "Do aptitude scores count toward CareerScore™?",
        a: "Yes. Your Aptitude Score is one of the three core readiness pillars averaged into the 50% Core Readiness portion of CareerScore™.",
      },
    ],
    related: ["skill-gap-analysis", "mock-interview", "career-score"],
  },
  {
    slug: "career-mentor",
    title: "AI Career Mentor",
    meta: {
      title: "AI Career Mentor - Profile-Grounded Guidance | CareerSphereAI",
      description:
        "Chat with Sphere, your AI Career Mentor grounded in your target role, skills, and CareerScore™—with persistent history and direct human support escalation.",
    },
    hero: {
      eyebrow: "AI Career Mentor",
      lead: "Guidance grounded in",
      highlight: "your actual skills and scores",
      description:
        "Ask Sphere about role transitions, interview prep, or what to learn next—and get advice informed by your profile, target role, and CareerScore™, with human escalation if needed.",
    },
    appHref: "/mentor",
    appLabel: "Open AI Mentor",
    status: "live",
    overview: {
      title: "Conversational mentoring connected to your workspace",
      description:
        "AI Mentor (/mentor) reads your profile context—including your target role, skills, and CareerScore™ progress summary—so recommendations stay relevant to where you actually stand. Conversations persist in your account history, and if an issue needs human review, you can escalate directly to our support team.",
    },
    capabilities: [
      {
        title: "Profile-grounded guidance",
        desc: "Sphere uses your target role, current skills, and score summary when answering questions.",
        available: true,
      },
      {
        title: "Next-step study & prep plans",
        desc: "Turn CareerScore weaknesses or skill gaps into concrete weekly preparation priorities.",
        available: true,
      },
      {
        title: "Interview & resume strategy",
        desc: "Ask for feedback on framing projects, preparing for behavioral rounds, or targeting roles.",
        available: true,
      },
      {
        title: "Persistent conversation history",
        desc: "Pick up earlier threads anytime without repeating your background.",
        available: true,
      },
      {
        title: "Context-aware starters",
        desc: "Personalized greetings and prompts help you start productive sessions quickly.",
        available: true,
      },
      {
        title: "Human escalation option",
        desc: "Escalate complex questions or account issues to the CareerSphereAI team from within chat.",
        available: true,
      },
    ],
    benefits: [
      { title: "Relevant to your profile", desc: "Answers reference your target role and readiness gaps rather than generic checklists." },
      { title: "Available whenever you study", desc: "Get structured direction late at night or right before an interview." },
      { title: "Connected to every module", desc: "Helps you decide whether to scan a resume, drill aptitude, or take a skill test next." },
      { title: "Human backup included", desc: "Escalate straight to our support team whenever human review is appropriate." },
    ],
    workflow: [
      { title: "Open AI Mentor", desc: "Launch /mentor to see your progress summary and personalized conversation greeting." },
      { title: "Ask your question", desc: "Ask about role fit, skill gaps, study plans, or upcoming interviews." },
      { title: "Apply the recommendations", desc: "Head straight to Skill Engine, ATS Scanner, or Interview Studio to act on advice." },
      { title: "Escalate if needed", desc: "Use the escalation option if you need human support on an issue." },
    ],
    faqs: [
      {
        q: "How many AI Mentor chats are included per plan?",
        a: "Free includes 5 AI chats per month, Starter includes 20 AI chats per day, and Pro / Pro Annual include unlimited AI chats.",
      },
      {
        q: "Does the AI Mentor see my progress?",
        a: "Yes. It uses your target role, skills, and performance summary inside your account so advice fits your current preparation stage.",
      },
      {
        q: "Can I reach a human if the AI cannot solve my issue?",
        a: "Yes. You can escalate a conversation from the mentor chat or email our team via the Contact page.",
      },
    ],
    related: ["skill-gap-analysis", "career-score", "mock-interview"],
  },
];

export function getFeatureBySlug(slug: string): FeaturePageData | undefined {
  return FEATURE_PAGES.find((f) => f.slug === slug);
}
