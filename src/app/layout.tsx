import type { Metadata, Viewport } from "next";
import { Playpen_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { env } from "@/lib/env";

/**
 * Playpen Sans is self-hosted by next/font at build time. It is exposed as a CSS
 * variable and prepended to the `Playpen Sans` fallback stack in globals.css and
 * tailwind.config.ts, preserving the original application typography.
 */
const playpenSans = Playpen_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-playpen-sans",
});

/**
 * Canonical host comes from the validated deployment setting so previews,
 * custom domains, and production all advertise the host that actually serves
 * the app. The literal fallback only applies to a malformed CLIENT_URL.
 */
function resolveSiteUrl(): URL {
  try {
    return new URL(env.clientUrl);
  } catch {
    return new URL("https://careersphereai.codenxte.com");
  }
}

const siteUrl = resolveSiteUrl();

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: "CareerSphereAI - AI Career Preparation & Readiness Platform",
  description:
    "Measure and build your job readiness with CareerScore tracking, ATS resume scanning, Skill Engine roadmaps, aptitude tests, AI video & resume interviews, pronunciation drills, and an AI Career Mentor.",
  keywords: [
    "AI career mentor",
    "ATS resume scanner",
    "AI mock interviews",
    "skill gap roadmap",
    "aptitude tests",
    "CareerScore",
  ],
  robots: "index, follow",
  openGraph: {
    title: "CareerSphereAI - AI Career Preparation & Readiness Platform",
    description:
      "Track your CareerScore, scan resumes for ATS compatibility, close skill gaps with Skill Engine roadmaps, and practice AI video interviews and pronunciation drills.",
    type: "website",
    url: siteUrl.toString(),
    images: ["/Logo.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "CareerSphereAI - AI Career Preparation & Readiness Platform",
    description:
      "Track your CareerScore, scan resumes for ATS compatibility, close skill gaps with Skill Engine roadmaps, and practice AI video interviews and pronunciation drills.",
    images: ["/Logo.png"],
  },
  icons: { icon: "/Logo.png" },
  other: {
    "google-adsense-account": "ca-pub-5666165043966449",
  },
};

export const viewport: Viewport = {
  themeColor: "#F5F7FF",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={playpenSans.variable}
      style={{ colorScheme: "light" }}
    >
      <head>
        {/* Google AdSense verification & core library script (rendered in initial SSR head for crawler verification) */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5666165043966449"
          crossOrigin="anonymous"
        />
      </head>
      <body className="bg-[#F5F7FF] font-sans text-[#1E293B] antialiased overflow-x-hidden">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
