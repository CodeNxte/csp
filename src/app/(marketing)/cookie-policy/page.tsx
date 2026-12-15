import type { Metadata } from "next";
import LegalPage, { type LegalPageData } from "@/features/marketing/components/LegalPage";

export const metadata: Metadata = {
  title: "Cookie Policy - CareerSphereAI",
  description:
    "How CareerSphereAI and its third parties (Razorpay, Google AdSense, Cloudflare Insights) use cookies and local storage, and what controls you have.",
  alternates: { canonical: "/cookie-policy" },
};

const data: LegalPageData = {
  title: "Cookie Policy",
  lead: "This page explains the cookies and browser storage used on careersphereai.codenxte.com, why each exists, and how you can control them.",
  updated: "4 December 2026",
  sections: [
    {
      heading: "1. Strictly necessary cookies",
      blocks: [
        ["Session cookie: after login, an httpOnly JWT cookie keeps you signed in. It is marked httpOnly (unreadable to page scripts) and is removed when you log out or the session expires.", "Preferences: the app may remember interface choices (e.g., sidebar state, theme settings) in local storage for usability only."],
        "These are required for the product to function; blocking them will prevent login and most workspace features.",
      ],
    },
    {
      heading: "2. Payment cookies (Razorpay)",
      blocks: [
        "During checkout, Razorpay may set cookies/identifiers that are strictly necessary to complete the payment session (UPI, cards, net banking), prevent fraud, and reconcile your order. See Razorpay's own policy for those cookies.",
      ],
    },
    {
      heading: "3. Analytics cookies",
      blocks: [
        "Where analytics are enabled (e.g., Cloudflare Insights), aggregate traffic data may be collected to understand site performance. These insights are aggregate-level and not used to build advertising profiles of you.",
      ],
    },
    {
      heading: "4. Advertising cookies (Google AdSense)",
      blocks: [
        ["Parts of the public site use Google AdSense, including its verification and measurement scripts. Google may set cookies to serve and measure ads, and to limit how often you see an ad.", "You can manage ad personalization through Google Ads Settings and your browser controls."],
      ],
    },
    {
      heading: "5. Browser storage used by product features",
      blocks: [
        ["Front-end state: the app keeps interface and session-restore state (e.g., via local storage) so the workspace behaves consistently.", "Media: mock interview and voice modules process audio/video in your browser in real time; they do not store recordings on your device beyond temporary processing buffers."],
      ],
    },
    {
      heading: "6. Managing cookies",
      blocks: [
        ["Your browser's settings control most cookies, including deletion and per-site blocking.", "Blocking necessary cookies will log you out and prevent sign-in, OTP verification, and checkout.", "Questions: support@careersphere.ai."],
      ],
    },
  ],
};

export default function Page() {
  return <LegalPage data={data} />;
}
