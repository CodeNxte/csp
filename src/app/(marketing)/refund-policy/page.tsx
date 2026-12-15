import type { Metadata } from "next";
import LegalPage, { type LegalPageData } from "@/features/marketing/components/LegalPage";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy - CareerSphereAI",
  description:
    "CareerSphereAI's refund and cancellation policy for Razorpay payments: INR plan pricing, self-serve cancellation from Billing, and case-by-case refund review.",
  alternates: { canonical: "/refund-policy" },
};

const data: LegalPageData = {
  title: "Refund & Cancellation Policy",
  lead: "We keep our Razorpay billing policy clear and transparent: you can start on the Free plan with no card required, cancel anytime from Billing, and request a refund review for billing errors or service failures.",
  updated: "4 December 2026",
  sections: [
    {
      heading: "1. Plans and Razorpay billing",
      blocks: [
        ["Free: ₹0 forever (no card required).", "Starter: ₹199 per month.", "Pro: ₹499 per month.", "Pro Annual: ₹3,999 per year."],
        "All payments are processed securely in INR via Razorpay (UPI, credit/debit cards, and net banking), with applicable taxes shown at checkout.",
      ],
    },
    {
      heading: "2. Free plan evaluation (no surprise trial charges)",
      blocks: [
        "CareerSphereAI provides a Free tier so you can evaluate ATS scanning, Skill Engine, Aptitude tests, and baseline AI interviews before paying. Paid upgrades are charged explicitly when you confirm Razorpay checkout—we do not enroll your card in hidden trial-to-paid auto-debits.",
      ],
    },
    {
      heading: "3. Cancellation",
      blocks: [
        ["You can cancel your paid plan anytime from Settings → Billing inside the workspace without emailing support.", "Cancellation stops future renewals and immediately switches your account back to the Free plan.", "Your saved resumes, ATS scan history, Skill Engine progress, and CareerScore™ records remain intact after returning to the Free plan."],
      ],
    },
    {
      heading: "4. When refunds may be approved",
      blocks: [
        ["Duplicate or accidental charges for the same plan.", "A confirmed technical failure on our side that prevented paid features from functioning during your billing period.", "A payment verification or settlement error caused by our system or Razorpay."],
        "Refund requests are reviewed case by case. Email support@careersphere.ai within 7 days of the transaction with your registered email, Razorpay payment ID/order reference, date, and issue description. Approved refunds are processed back to the original payment method within 5–7 business days (subject to bank/Razorpay settlement timelines).",
      ],
    },
    {
      heading: "5. Non-refundable cases",
      blocks: [
        ["Change of mind after a paid plan has been activated and used.", "Unused monthly or annual quotas (resumes, AI chats, interviews, or voice sessions) remaining at cancellation or period end.", "Dissatisfaction with specific AI-generated scores or feedback: ATS scores, CareerScore™, and interview evaluations are guidance tools and not guaranteed hiring outcomes."],
      ],
    },
    {
      heading: "6. Chargebacks",
      blocks: [
        "Please contact support@careersphere.ai before raising a bank chargeback—billing and verification issues are usually resolved much faster directly. Confirmed abusive chargebacks may result in account suspension.",
      ],
    },
    {
      heading: "7. Billing support contact",
      blocks: [
        "For billing, cancellation, or refund questions, email support@careersphere.ai with your registered email address and Razorpay payment reference.",
      ],
    },
  ],
};

export default function Page() {
  return <LegalPage data={data} />;
}
