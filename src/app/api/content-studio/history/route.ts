import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";

export async function GET(req: Request) {
  try {
    const session = await getSessionUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const items = await prisma.contentHistory.findMany({
      where: { userId: session.id },
      orderBy: { created_at: "desc" },
      take: 50,
    });

    return NextResponse.json({
      success: true,
      data: items,
    });
  } catch (error) {
    console.error("[ContentStudio] GET history error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve history" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSessionUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get("id");

    if (idParam) {
      const id = parseInt(idParam, 10);
      if (isNaN(id)) {
        return NextResponse.json({ error: "Invalid ID parameter" }, { status: 400 });
      }

      await prisma.contentHistory.deleteMany({
        where: {
          id,
          userId: session.id,
        },
      });

      return NextResponse.json({
        success: true,
        message: "Item deleted successfully",
      });
    }

    // If no ID specified, delete all items belonging to this user
    await prisma.contentHistory.deleteMany({
      where: {
        userId: session.id,
      },
    });

    return NextResponse.json({
      success: true,
      message: "History cleared successfully",
    });
  } catch (error) {
    console.error("[ContentStudio] DELETE history error:", error);
    return NextResponse.json(
      { error: "Failed to delete history item" },
      { status: 500 }
    );
  }
}

