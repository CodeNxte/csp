import type { Metadata } from "next";
import Register from "@/features/auth/Register/index";

export const metadata: Metadata = {
  title: "Create an Account - CareerSphereAI",
  description:
    "Join CareerSphereAI to transform your career trajectory with AI-driven skill roadmaps, ATS resume optimization, and mock interview practice.",
  robots: "noindex, follow",
};

export default function Page() {
  return <Register />;
}

