import React from "react";
import { PRODUCT_FACTS } from "@/features/marketing/data/site";

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function operatorOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: PRODUCT_FACTS.operatorName,
    url: PRODUCT_FACTS.operatorUrl,
    email: PRODUCT_FACTS.supportEmail,
  };
}

export function softwareApplicationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: PRODUCT_FACTS.productName,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    url: PRODUCT_FACTS.productUrl,
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function faqJsonLd(
  faqs: Array<{ question?: string; answer?: string; q?: string; a?: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question ?? f.q ?? "",
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer ?? f.a ?? "",
      },
    })),
  };
}
