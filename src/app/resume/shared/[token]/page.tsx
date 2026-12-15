import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import ResumeDocument from "@/features/builds/ResumeBuilder/templates/templateEngine";
import type { ResumeContent } from "@/features/builds/ResumeBuilder/contentModel";

export const metadata: Metadata = {
  title: "Shared Resume - CareerSphereAI",
  robots: { index: false, follow: false },
};

/** Token-gated: never static - every token resolves at request time. */
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

/** GET /resume/shared/:token - public read-only shared resume (token-gated, no login). */
export default async function SharedResumePage(ctx: Ctx) {
  const token = (await ctx.params).token ?? "";
  if (!/^[0-9a-f]{48}$/i.test(token)) notFound();
  let row = null;
  try {
    row = await prisma.resume.findFirst({
      where: { shareToken: token.toLowerCase(), published: true },
      select: { title: true, template: true, content: true, updated_at: true },
    });
  } catch (error) {
    console.error("[SharedResumePage] Resume lookup fallback:", error);
    return notFound();
  }
  if (!row) return notFound();
  const content = (row.content && typeof row.content === "object" ? row.content : {}) as ResumeContent;
  const updated = row.updated_at ? new Date(row.updated_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : null;

  return (
    <main className="min-h-dvh bg-bgCanvas px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <p className="text-center text-xs text-muted">
          Shared resume{row.title ? ` - ${row.title}` : ""}{updated ? ` · Updated ${updated}` : ""}
        </p>
        <div className="mt-3 rounded-xl bg-white p-5 shadow-elevated sm:p-8">
          <ResumeDocument content={content} template={row.template || "s30-03"} />
        </div>
        <p className="mt-4 text-center text-[11px] text-muted">Created with CareerSphereAI</p>
      </div>
    </main>
  );
}
