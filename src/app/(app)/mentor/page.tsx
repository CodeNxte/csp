import type { Metadata } from "next";
import AIMentor from "@/features/mentor/AIMentor/index";

export const metadata: Metadata = {
  title: "AI Career Mentor - CareerSphereAI",
  description:
    "Chat with Sphere, your dedicated 24/7 AI career co-pilot, for tailored interview advice, resume critique, and learning strategies.",
};

export default function MentorPage() {
  return <AIMentor />;
}
