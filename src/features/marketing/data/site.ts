/**
 * Marketing site navigation, footer data, and centralized CareerSphereAI tokens.
 */

export interface MarketingLink {
  label: string;
  href: string;
}

export const BENTO_CHROME_SHELL = "mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8";

export const BENTO_SHELL = "mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8";

export const BENTO_SECTION_CLASS =
  "flex w-full flex-col justify-center overflow-x-hidden py-16 lg:py-20";

export const BENTO_SECTION_TINT_CLASS = `${BENTO_SECTION_CLASS} border-y border-[#E2E8F0] bg-[#FAFBFF]/75 backdrop-blur-[2px]`;

export const BENTO_CANVAS_BASE = "bg-[#F5F7FF]";

export const BENTO_CANVAS_CLASS =
  "bg-[#F5F7FF] bg-[url('/image.png')] bg-cover bg-center bg-no-repeat";

export const BENTO_CARD_CLASS =
  "h-full flex flex-col justify-between rounded-[16px] border border-[#E2E8F0] bg-white shadow-card hover:border-[#C7D9FF] hover:shadow-card-hover transition-all duration-200";

export const BENTO_GRADIENT_CARD_CLASS =
  "h-full flex flex-col justify-between rounded-[20px] border border-[#C7D9FF] bg-gradient-to-br from-[#EFF6FF] via-white to-[#F3EFFF] shadow-card hover:border-[#2563EB] hover:shadow-card-hover transition-all duration-200";

export const BENTO_GRADIENT_CTA =
  "rounded-[10px] bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] text-white shadow-[0_2px_12px_rgba(37,99,235,0.20)] transition-all duration-200 hover:opacity-95 hover:shadow-[0_8px_24px_rgba(37,99,235,0.25)]";

export const BENTO_PILL_PRIMARY =
  "rounded-[10px] bg-[#2563EB] text-white shadow-card transition-all duration-200 hover:bg-[#1D4ED8] hover:shadow-card-hover";

export const BENTO_PILL_SECONDARY =
  "rounded-[10px] border border-[#C7D9FF] bg-white text-[#11183F] shadow-card transition-all duration-200 hover:border-[#2563EB] hover:bg-[#EFF6FF] hover:text-[#2563EB]";

export const BENTO_TEXT_GRADIENT =
  "bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] bg-clip-text text-transparent";

export const BENTO_GRID_CLASS = "grid auto-rows-fr";

export const MARKETING_NAV: MarketingLink[] = [
  { label: "Home", href: "/" },
  { label: "Features", href: "/features" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "FAQ", href: "/faq" },
];

export const FEATURE_MENU: MarketingLink[] = [
  { label: "CareerScore™ Tracking", href: "/features/career-score" },
  { label: "Skill Engine Roadmaps", href: "/features/skill-gap-analysis" },
  { label: "ATS Resume Scanner", href: "/features/resume-builder" },
  { label: "AI Video & Resume Interviews", href: "/features/mock-interview" },
  { label: "Voice, Vocab & Speed Drills", href: "/features/voice-practice" },
  { label: "Aptitude Tests", href: "/features/aptitude-sql" },
  { label: "AI Career Mentor", href: "/features/career-mentor" },
];

export const PRODUCT_FACTS = {
  productName: "CareerSphere AI",
  productHost: "careersphereai.codenxte.com",
  productUrl: "https://careersphereai.codenxte.com",
  operatorName: "CodeNxte Web & Software Solutions",
  operatorUrl: "https://www.codenxte.com",
  operatorRegion: "Tamil Nadu, India",
  operatorCountry: "IN",
  supportEmail: "support@careersphere.ai",
  mentorName: "Sphere",
  mentorEmail: "Sphere@careersphereai.codenxte.com",
  roleCatalogSize: 74,
} as const;

export const FOOTER_LINKS: Record<string, MarketingLink[]> = {
  Modules: [
    { label: "CareerScore™ Tracking", href: "/features/career-score" },
    { label: "Skill Engine Roadmaps", href: "/features/skill-gap-analysis" },
    { label: "ATS Resume Scanner", href: "/features/resume-builder" },
    { label: "AI Video & Resume Interviews", href: "/features/mock-interview" },
    { label: "Voice & Speed Drills", href: "/features/voice-practice" },
  ],
  Resources: [
    { label: "All Features", href: "/features" },
    { label: "Aptitude Tests", href: "/features/aptitude-sql" },
    { label: "AI Career Mentor", href: "/features/career-mentor" },
    { label: "Career Paths", href: "/career-paths" },
    { label: "How It Works", href: "/how-it-works" },
  ],
  Company: [
    { label: "About Us", href: "/about" },
    { label: "Pricing", href: "/pricing" },
    { label: "Contact", href: "/contact" },
    { label: "Help Center", href: "/help-center" },
    { label: "FAQ", href: "/faq" },
  ],
  Legal: [
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms & Conditions", href: "/terms" },
    { label: "Refund & Cancellation Policy", href: "/refund-policy" },
    { label: "Cookie Policy", href: "/cookie-policy" },
    { label: "Disclaimer", href: "/disclaimer" },
  ],
};
