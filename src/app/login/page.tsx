import type { Metadata } from "next";
import { LoginScreen } from "./login-screen";

export const metadata: Metadata = {
  title: "Sign in | CareerSphereAI",
  description: "Sign in to your CareerSphereAI account to continue your career journey.",
  robots: "noindex, follow",
};

export default function LoginPage() {
  return <LoginScreen />;
}
