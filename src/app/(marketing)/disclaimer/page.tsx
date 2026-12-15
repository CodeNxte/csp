import type { Metadata } from "next";
import LegalPage, { type LegalPageData } from "@/features/marketing/components/LegalPage";

export const metadata: Metadata = {
  title: "Disclaimer - CareerSphereAI",
  description:
    "What CareerSphereAI's AI guidance is and isn't: informational career preparation, AI-generated scores and feedback, employment outcomes, and the accuracy of content.",
  alternates: { canonical: "/disclaimer" },
};

const data: LegalPageData = {
  title: "Disclaimer",
  lead: "CareerSphereAI is a preparation platform. This page states plainly what our tools can and cannot promise.",
  updated: "4 December 2026",
  sections: [
    {
      heading: "1. General information only",
      blocks: [
        "Content on this site and generated features - resume wording, interview questions and evaluations, skill roadmaps, mentor advice, and career path information - is for informational and educational purposes. It is not professional, legal, financial, or employment advice.",
      ],
    },
    {
      heading: "2. AI-generated results",
      blocks: [
        ["Scores in the product (ATS resume scores, interview evaluations, CareerScore™, skill levels) are AI-generated estimates based on your inputs and our models. They indicate preparation levels; they do not certify competence and are not recognized qualifications.", "AI outputs can be inaccurate or incomplete. Use them as feedback to improve, and verify anything high-stakes independently.", "Interview practice results depend heavily on factors outside the platform - your effort, day-to-day performance, and the specific employer's process."],
      ],
    },
    {
      heading: "3. No employment outcomes promised",
      blocks: [
        "CareerSphereAI does not guarantee interviews, offers, salary outcomes, visa or immigration results, or admission to any program, and does not represent that any particular result will occur from using the platform.",
      ],
    },
    {
      heading: "4. Third-party content and services",
      blocks: [
        ["The platform depends on third-party services (e.g., Razorpay for payments, AI service providers, Google AdSense on public pages). We do not control their availability or policies.", "Salary values or role requirements, where referenced, reflect the datasets in our role catalog and may not match your market or employer."],
      ],
    },
    {
      heading: "5. Platform updates",
      blocks: [
        "Product features, question banks, and AI routing models may evolve over time to improve accuracy and reliability. We describe currently live capabilities on our feature pages.",
      ],
    },
    {
      heading: "6. Your responsibility",
      blocks: [
        ["Do not submit other people's data or documents without their consent.", "Review your resume and application content before sending it to employers - you are responsible for its accuracy.", "Keep your account secure; never share OTPs or session cookies."],
      ],
    },
    {
      heading: "7. Contact",
      blocks: [
        "Questions about this disclaimer: support@careersphere.ai.",
      ],
    },
  ],
};

export default function Page() {
  return <LegalPage data={data} />;
}
