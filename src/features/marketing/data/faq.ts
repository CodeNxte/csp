export interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export const PRODUCT_FAQS: FAQItem[] = [
  {
    id: "careerscore-formula",
    category: "CareerScore & Metrics",
    question: "How is my 0–100 CareerScore calculated?",
    answer:
      "CareerScore uses a transparent weighted formula: 50% comes from your Skill Engine assessment score (30-mark topic tests and 50-mark Final Exams), and 50% comes from the equal average of your Resume ATS compatibility score, Communication evaluation score, and Aptitude test accuracy.",
  },
  {
    id: "skill-engine-stages",
    category: "Skill Engine",
    question: "How do Skill Engine roadmaps and Final Exams unlock?",
    answer:
      "Select any target IT role to generate a structured multi-stage roadmap. You take 30-mark interactive assessments on individual stage skills and unlock the 50-mark Final Readiness Exam as you build mastery across the stage.",
  },
  {
    id: "ats-formats",
    category: "Resume & ATS",
    question: "Which file formats are supported by the Dual-Mode ATS Scanner?",
    answer:
      "The ATS Resume Scanner supports PDF, DOCX, and TXT uploads up to 10 MB, or you can scan any resume created directly inside the CareerSphereAI Resume Builder. Both General ATS and Role-Based JD comparison modes are included.",
  },
  {
    id: "interview-studio",
    category: "Interview Studio",
    question: "What modes are inside AI Interview Studio?",
    answer:
      "Interview Studio provides a timed 10-question Role-Based Mock Interview, a hands-free Resume-Grounded Interview that adapts difficulty based on your spoken answers, and a searchable Question Bank covering technical and behavioral rounds.",
  },
  {
    id: "voice-practice",
    category: "Voice Practice",
    question: "What can I practice in Voice Practice?",
    answer:
      "Voice Practice combines 4 real modules: structured Speaking Mock workplace scenarios, a 10-level Vocabulary builder, Speed Drills for articulation fluency, and open Live Speaking conversation practice with grammar and pacing feedback.",
  },
  {
    id: "privacy-data",
    category: "Privacy & Security",
    question: "Does CareerSphereAI strip PII before AI evaluation?",
    answer:
      "Yes. Email addresses, phone numbers, and government ID patterns are redacted before spoken transcripts or interview turns are passed to AI evaluation models, and all account data is governed by CodeNxte Web & Software Solutions privacy controls.",
  },
];
