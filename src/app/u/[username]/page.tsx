import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import PublicProfile from "@/features/public/PublicProfile/index";
import { findPublicProfileUser } from "@/lib/public-profile";
import { GlobalLoader } from "@/components/shared/GlobalLoader";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { username } = await params;
    const user = await findPublicProfileUser(username);

    if (!user) {
      return {
        title: "User Not Found - CareerSphereAI",
        robots: { index: false, follow: false },
      };
    }

    const title = `${user.name} | Career Profile on CareerSphereAI`;
    const roleText = user.target_role ? ` Aspiring ${user.target_role}.` : "";
    const bioText = user.bio ? ` "${user.bio.slice(0, 100)}..."` : "";
    const description = `${user.name} (@${user.username}) on CareerSphereAI.${roleText}${bioText} Track verified readiness, skill assessments, and career achievements.`;
    const avatar = user.profile_image || "/Logo.png";

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "profile",
        url: `/u/${encodeURIComponent(user.username)}`,
        images: [
          {
            url: avatar,
            width: 800,
            height: 800,
            alt: `${user.name}'s profile picture`,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [avatar],
      },
    };
  } catch {
    return {
      title: "User Profile - CareerSphereAI",
      robots: { index: false, follow: false },
    };
  }
}

/**
 * GET /u/:username - public profile shell.
 *
 * The profile itself is loaded client-side from
 * GET /api/data/public-profile/:username (see features/public/PublicProfile).
 * The username is resolved on the server first so a username with no account
 * answers a real 404 instead of a 200 that renders an "Unknown User" shell.
 */
export default async function PublicProfilePage({ params }: PageProps) {
  let user = null;
  try {
    const { username } = await params;
    user = await findPublicProfileUser(username);
  } catch {
    return notFound();
  }
  if (!user) return notFound();
  return (
    <Suspense fallback={<GlobalLoader variant="page" label="Loading public profile…" />}>
      <PublicProfile />
    </Suspense>
  );
}