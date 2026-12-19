import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://careersphereai.codenxte.com"),
  title: {
    default: "CareerSphereAI — AI Career Readiness, Skill Validation & Interview Studio",
    template: "%s | CareerSphereAI",
  },
  description:
    "Measure your CareerScore™, close skill gaps with 30-mark & 50-mark assessments, optimize your resume for ATS parsers, practice aptitude tests, and rehearse AI video and voice interviews.",
  icons: {
    icon: "/Logo.png",
    apple: "/Logo.png",
  },
  openGraph: {
    title: "CareerSphereAI — AI Career Readiness & Interview Intelligence",
    description:
      "All-in-one AI career development platform: CareerScore™ analytics, Skill Engine roadmaps, Dual-Mode ATS Scanner, AI Video Interviews, and Voice Practice.",
    type: "website",
    images: ["/Logo.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3185F6",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh bg-[#F5F6FF] font-sans text-[#111B55] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
