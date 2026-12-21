import type { MetadataRoute } from "next";
import { prisma } from "@/server/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
export const revalidate = 86400; // revalidate at most once per 24 hours

/** Static routes: core landing pages + all feature & marketing + legal pages. */
const FEATURES = [
  "/features/resume-builder",
  "/features/mock-interview",
  "/features/skill-gap-analysis",
  "/features/career-score",
  "/features/voice-practice",
  "/features/aptitude-sql",
  "/features/career-mentor",
];

const MARKETING = [
  "/features",
  "/how-it-works",
  "/career-paths",
  "/pricing",
  "/about",
  "/contact",
  "/faq",
  "/help-center",
];

const LEGAL = [
  "/privacy-policy",
  "/terms",
  "/cookie-policy",
  "/refund-policy",
  "/disclaimer",
];

const STATIC_PATHS: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "", priority: 1.0, changeFrequency: "weekly" },
  { path: "/pricing", priority: 0.9, changeFrequency: "monthly" },
  { path: "/features", priority: 0.9, changeFrequency: "monthly" },
  ...FEATURES.map((path) => ({ path, priority: 0.8, changeFrequency: "monthly" as const })),
  ...MARKETING.map((path) => ({ path, priority: 0.7, changeFrequency: "monthly" as const })),
  ...LEGAL.map((path) => ({ path, priority: 0.3, changeFrequency: "yearly" as const })),
  { path: "/register", priority: 0.7, changeFrequency: "yearly" },
  { path: "/login", priority: 0.5, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = env.clientUrl.replace(/\/+$/, "");

  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = STATIC_PATHS.map((route) => ({
    url: `${baseUrl}${route.path || ""}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  // Dynamic public verified user profiles
  let candidateRoutes: MetadataRoute.Sitemap = [];
  try {
    const publicUsers = await prisma.user.findMany({
      where: {
        suspended: false,
        banned: false,
        verified: true,
      },
      select: {
        username: true,
        updated_at: true,
      },
      take: 500,
      orderBy: { xp: "desc" },
    });

    candidateRoutes = publicUsers.map((u) => ({
      url: `${baseUrl}/u/${encodeURIComponent(u.username)}`,
      lastModified: u.updated_at || new Date(),
      changeFrequency: "weekly",
      priority: 0.6,
    }));
  } catch {
    /* Fallback to static routes if database is unreachable during build */
  }

  return [...staticRoutes, ...candidateRoutes];
}
