import React from "react";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";

export default async function SharedResumePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <div className="min-h-screen bg-[#F5F6FF] py-12 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#3185F6] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          <span>CareerSphereAI</span>
        </Link>
        <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-8 shadow-soft space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#111B55]">Shared Resume Snapshot</h1>
              <p className="text-xs text-[#68739B]">Token: {token}</p>
            </div>
          </div>
          <p className="text-sm text-[#68739B]">
            Sign in or open your Resume Builder workspace to manage and share interactive resume snapshots.
          </p>
          <Link
            href="/resume"
            className="inline-flex items-center rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-white"
          >
            Open Resume Builder
          </Link>
        </div>
      </div>
    </div>
  );
}
