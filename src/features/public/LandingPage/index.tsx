"use client";
/**
 * CareerSphereAI Complete Landing Page
 * Covers: Navigation, Hero + Product Illustration, Product Overview & AI Modules,
 * Workflow, Progress & Achievements, Benefits Matrix, Pricing (real plans),
 * FAQ, CareerScore Readiness Framework + Conversion CTA, and Footer.
 */
import { Toaster } from "react-hot-toast";
import { MotionConfig } from "framer-motion";
import SharedNavbar from "@/features/marketing/components/SharedNavbar";
import SharedFooter from "@/features/marketing/components/SharedFooter";
import CanvasBackdrop from "@/features/marketing/components/CanvasBackdrop";
import {
  JsonLd,
  organizationJsonLd,
  softwareApplicationJsonLd,
  webSiteJsonLd,
} from "@/features/marketing/components/JsonLd";
import { BENTO_CANVAS_BASE } from "@/features/marketing/data/site";
import HeroSection from "@/features/public/LandingPage/components/HeroSection";
import EcosystemGrid from "@/features/public/LandingPage/components/EcosystemGrid";
import ProgressionMatrix from "@/features/public/LandingPage/components/ProgressionMatrix";
import LandingPricingAndFaq from "@/features/public/LandingPage/components/LandingPricingAndFaq";
import ReadinessFramework from "@/features/public/LandingPage/components/ReadinessFramework";

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className={`relative isolate min-h-dvh w-full overflow-x-hidden ${BENTO_CANVAS_BASE} text-[#1E293B]`}>
        <CanvasBackdrop />
        <JsonLd data={[organizationJsonLd(), softwareApplicationJsonLd(), webSiteJsonLd()]} />
        <SharedNavbar />
        <main id="main-content" className="relative w-full">
          <HeroSection />
          <EcosystemGrid />
          <ProgressionMatrix />
          <LandingPricingAndFaq />
          <ReadinessFramework />
        </main>
        <SharedFooter />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: "#FFFFFF",
              color: "#1E293B",
              border: "1px solid #E2E8F0",
              borderRadius: "10px",
              fontSize: "14px",
              boxShadow: "0 2px 12px rgba(30, 64, 175, 0.08)",
            },
          }}
        />
      </div>
    </MotionConfig>
  );
}
