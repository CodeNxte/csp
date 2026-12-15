import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "CareerSphereAI — AI-Powered Career Readiness, Skill Engine & Interview Studio",
  description:
    "Track your 0–100 CareerScore™, master skill roadmaps, optimize your resume with Dual-Mode ATS Diagnostics, and rehearse AI interviews in one luminous workspace.",
  openGraph: {
    title: "CareerSphereAI — AI Career Readiness Platform",
    description:
      "Your AI-powered learning partner for a brighter career future: CareerScore™, Skill Engine, ATS Analyzer, Interview Studio, and Sphere AI Mentor.",
    type: "website",
    images: ["/Logo.png"],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh font-sans text-[#11183F] antialiased selection:bg-[#6366F1]/20 selection:text-[#11183F]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
