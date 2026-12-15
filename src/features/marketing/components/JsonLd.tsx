/**
 * Server component emitting JSON-LD structured data. Per Next.js guidance the
 * payload is serialized with escaped angle brackets and injected as a
 * script tag inside the page.
 */
import { PRODUCT_FACTS } from "@/features/marketing/data/site";

export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

/** Product (brand) identity plus the operator that owns it. */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: PRODUCT_FACTS.productName,
    alternateName: "CareerSphereAI",
    url: PRODUCT_FACTS.productUrl,
    logo: `${PRODUCT_FACTS.productUrl}/Logo.png`,
    description:
      "AI-powered career preparation platform for CareerScore tracking, ATS resume scanning, Skill Engine roadmaps, aptitude tests, AI video and resume interviews, pronunciation drills, and AI mentoring.",
    email: PRODUCT_FACTS.supportEmail,
    parentOrganization: {
      "@type": "Organization",
      name: PRODUCT_FACTS.operatorName,
      url: PRODUCT_FACTS.operatorUrl,
      address: {
        "@type": "PostalAddress",
        addressRegion: PRODUCT_FACTS.operatorRegion,
        addressCountry: PRODUCT_FACTS.operatorCountry,
      },
    },
  };
}

/** The operating company itself (CodeNxte Web & Software Solutions). */
export function operatorOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: PRODUCT_FACTS.operatorName,
    url: PRODUCT_FACTS.operatorUrl,
    email: PRODUCT_FACTS.supportEmail,
    description: `Software company that designs, engineers, and operates ${PRODUCT_FACTS.productName}, an AI career readiness platform.`,
    address: {
      "@type": "PostalAddress",
      addressRegion: PRODUCT_FACTS.operatorRegion,
      addressCountry: PRODUCT_FACTS.operatorCountry,
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: PRODUCT_FACTS.supportEmail,
        availableLanguage: ["English"],
      },
    ],
    brand: {
      "@type": "Brand",
      name: PRODUCT_FACTS.productName,
      url: PRODUCT_FACTS.productUrl,
    },
  };
}

/** WebSite schema for the home page. */
export function webSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: PRODUCT_FACTS.productName,
    alternateName: "CareerSphereAI",
    url: PRODUCT_FACTS.productUrl,
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: PRODUCT_FACTS.operatorName,
      url: PRODUCT_FACTS.operatorUrl,
    },
  };
}

/** FAQPage schema from a list of {q, a} items. Only pass FAQs that are visible on the page. */
export function faqJsonLd(items: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** BreadcrumbList schema for nested pages. */
export function breadcrumbJsonLd(parts: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: parts.map((part, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: part.name,
      item: part.url,
    })),
  };
}

/** SoftwareApplication schema describing CareerSphere AI modules and transparent INR pricing. */
export function softwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: PRODUCT_FACTS.productName,
    alternateName: "CareerSphereAI",
    applicationCategory: "EducationalApplication",
    applicationSubCategory: "Career preparation software",
    operatingSystem: "Web",
    url: PRODUCT_FACTS.productUrl,
    inLanguage: "en",
    description:
      "AI career preparation platform by CodeNxte Web & Software Solutions combining CareerScore™ tracking, ATS resume scanning, Skill Engine roadmaps, aptitude tests, AI video and resume interviews, pronunciation drills, and AI career mentoring.",
    featureList: [
      "CareerScore™ readiness tracking (0-100)",
      "Skill Engine roadmaps with 30-mark tests and 50-mark Final Exams",
      "ATS Resume Scanner for PDF, DOCX, and TXT files",
      "AI Video & Resume Interviews with per-answer evaluation",
      "Vocabulary and Speed Drill speaking practice",
      "Timed Quantitative, Logical Reasoning, and Verbal Aptitude tests",
      "AI Career Mentor grounded in your profile",
    ],
    publisher: {
      "@type": "Organization",
      name: PRODUCT_FACTS.operatorName,
      url: PRODUCT_FACTS.operatorUrl,
    },
    offers: [
      { "@type": "Offer", name: "Free Plan", price: "0", priceCurrency: "INR" },
      { "@type": "Offer", name: "Starter Plan", price: "199", priceCurrency: "INR" },
      { "@type": "Offer", name: "Pro Plan", price: "499", priceCurrency: "INR" },
      { "@type": "Offer", name: "Pro Annual Plan", price: "3999", priceCurrency: "INR" },
    ],
  };
}
