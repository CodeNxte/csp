import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = env.clientUrl.replace(/\/+$/, "");

  return {
    rules: [
      {
        // Google AdSense crawler: full access to contextual page content and verification assets
        userAgent: "Mediapartners-Google",
        allow: "/",
      },
      {
        userAgent: "*",
        allow: [
          "/",
          "/features",
          "/features/",
          "/how-it-works",
          "/career-paths",
          "/pricing",
          "/about",
          "/contact",
          "/faq",
          "/help-center",
          "/privacy-policy",
          "/terms",
          "/cookie-policy",
          "/refund-policy",
          "/disclaimer",
          "/login",
          "/register",
          "/u/",
          "/ads.txt",
        ],
        disallow: [
          "/api/",
          "/admin",
          "/admin/",
          "/admin-login",
          "/dashboard",
          "/dashboard/",
          "/career-score",
          "/resume",
          "/content",
          "/studio",
          "/mentor",
          "/skills",
          "/voice",
          "/billing",
          "/settings",
          "/refer",
          "/aptitude",
          "/daily-challenge",
          "/explorers",
          "/history",
          "/leaderboard",
          "/achievements",
          "/notifications",
          "/reset-password/",
          "/verify-email/",
          "/verify-otp",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
