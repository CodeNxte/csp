export interface ProductFaqItem {
  q: string;
  a: string;
  category: string;
}

export const PRODUCT_FAQS: ProductFaqItem[] = [
  {
    category: "CareerScore™",
    q: "How is CareerScore™ calculated?",
    a: "CareerScore™ is a 0–100 weighted readiness metric composed of 50% Skill Score (from verified Skill Engine topic quizzes and 50-mark exams) plus 50% Core Pillars split evenly across Resume ATS Score (16.7%), Communication Score (16.7%), and Aptitude Score (16.7%).",
  },
  {
    category: "Skill Engine",
    q: "How do Skill Engine roadmaps and 50-mark exams work?",
    a: "Pick a target role or custom skill to generate a 4-stage sequential roadmap. Clearing each topic's 30-mark quiz unlocks the next stage and opens the final 50-mark mastery exam, earning verified credentials and CareerScore™ boosts.",
  },
  {
    category: "Resume & ATS",
    q: "What makes the Dual-Mode ATS Resume Scanner different?",
    a: "You can run a General Parse Mode to check formatting, readability, and impact verbs, or switch to Role-Based JD Mode to score your PDF/DOCX resume against a target job description with exact matched and missing keyword diagnostics.",
  },
  {
    category: "Interview Studio",
    q: "How does AI Interview Studio evaluate my answers?",
    a: "Each 15-minute behavioral, technical, resume deep-dive, or video interview is graded across defined rubrics—Technical Depth, STAR Structure, Clarity, and Role Alignment—producing a collapsible Q&A report.",
  },
  {
    category: "Voice Practice",
    q: "What does Voice Practice train?",
    a: "Voice Practice combines timed Speaking Mock scenarios, Live Speaking grammar feedback, a 10-level Career Vocabulary roadmap, and a 10-level Speed Drill track to improve pacing (WPM), pronunciation, and filler-word control.",
  },
  {
    category: "Privacy & Accounts",
    q: "Are my uploaded resumes and interview transcripts private?",
    a: "Yes. Resumes, interview reports, and personal CareerScore™ analytics are private to your account by default and are only shared externally if you explicitly export a Share Card.",
  },
];
