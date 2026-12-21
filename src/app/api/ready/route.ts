import { NextResponse } from "next/server";
import { prisma } from "@/server/db";

export const dynamic = "force-dynamic";

/** GET /api/ready - readiness probe (DB reachable). */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ success: true, ready: true, timestamp: new Date().toISOString() });
  } catch {
    return NextResponse.json({ success: false, ready: false }, { status: 503 });
  }
}
