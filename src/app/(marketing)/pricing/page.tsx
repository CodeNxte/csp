import type { Metadata } from "next";
import PricingPage from "@/features/public/PricingPage/index";
import { billingFaqs } from "@/features/public/PricingPage/components/pricingData";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  JsonLd,
  softwareApplicationJsonLd,
} from "@/features/marketing/components/JsonLd";
import { PRODUCT_FACTS } from "@/features/marketing/data/site";

export const metadata: Metadata = {
  title: "Pricing — Free, Starter ₹199, Pro ₹499 & Annual ₹3,999 (INR/USD) | CareerSphere AI",
  description:
    "Compare CareerSphere AI plans with a granular per-module matrix: Free (₹0), Starter (₹199/mo · ~$2.50), Pro (₹499/mo · ~$6), Pro Annual (₹3,999/yr · ~$48). Signature-verified Razorpay checkout, instant activation, one-click cancellation.",
  keywords: [
    "CareerSphere AI pricing",
    "AI interview prep pricing INR",
    "ATS resume scanner plans",
    "Razorpay career platform",
    "AI mentor plan comparison",
  ],
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing — CareerSphere AI",
    description:
      "Granular plan matrix, candidate ROI breakdown, and billing security details. Start free with zero card required; cancel anytime.",
    url: "/pricing",
    type: "website",
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pricing — CareerSphere AI",
    description:
      "Free, Starter ₹199/mo, Pro ₹499/mo, Pro Annual ₹3,999/yr. Razorpay INR checkout with instant activation.",
    images: ["/Logo.png"],
  },
};

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          softwareApplicationJsonLd(),
          faqJsonLd(billingFaqs),
          breadcrumbJsonLd([
            { name: "Home", url: PRODUCT_FACTS.productUrl },
            { name: "Pricing", url: `${PRODUCT_FACTS.productUrl}/pricing` },
          ]),
        ]}
      />
      <PricingPage />
    </>
  );
}
