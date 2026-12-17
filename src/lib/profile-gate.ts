import type { NextResponse } from "next/server";
import { fail } from "@/lib/api-response";

export function profileIncompleteResponse(missing?: string[]): NextResponse;
export function profileIncompleteResponse(req: Request, session?: unknown): Promise<NextResponse | null>;
export function profileIncompleteResponse(
  missingOrReq: string[] | Request = [],
  _session?: unknown,
): NextResponse | Promise<NextResponse | null> {
  if (!Array.isArray(missingOrReq)) {
    // Per PROJECT_MEMORY: profile-completion lock is removed so features open after login.
    return Promise.resolve(null);
  }
  return fail(
    "Complete your profile target role and skills to personalize this workflow.",
    403,
    {
      errorCode: "PROFILE_INCOMPLETE",
      missing: missingOrReq,
    },
  );
}
