import type { Metadata } from "next";
import { ExplorersContainer } from "@/features/explorers/components/explorers-container";

export const metadata: Metadata = {
  title: "Role & Skill Matching - CareerSphereAI",
  description:
    "Explore career roles, view real-time skill match scores against your assessments, and browse verified IT skills.",
};

export default function RoleExplorerPage() {
  return <ExplorersContainer />;
}
