import { NextResponse } from "next/server";
import { PLANS } from "@/lib/game";

/** GET /api/billing/plans - public plan catalog (amounts server-derived at order time). */
export async function GET() {
  return NextResponse.json(
    { success: true, data: Object.values(PLANS) },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
