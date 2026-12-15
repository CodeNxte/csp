import type { Metadata } from "next";
import ForgotPassword from "@/features/auth/ForgotPassword/index";

export const metadata: Metadata = {
  title: "Forgot Password - CareerSphereAI",
  description: "Reset your CareerSphereAI account password securely.",
  robots: "noindex, follow",
};

export default function Page() {
  return <ForgotPassword />;
}

