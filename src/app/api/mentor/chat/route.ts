import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { env } from "@/lib/env";
import { generateContent } from "@/lib/ai";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/mentor/chat - quota-gated (free users), offline-tolerant 200.
 * GET /api/mentor/history - last 50 mentor_chat entries as messages[].
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.slice(0, 2000) : "";
  if (!message.trim()) return fail("Message is required", 400);

  try {
    const user = await prisma.user.findUnique({ where: { id: session.id }, select: { planId: true } });
    const isFree = (user?.planId ?? "free") === "free";
    if (isFree) {
      const startOfDay = new Date();
      startOfDay.setUTCHours(0, 0, 0, 0);
      const used = await prisma.contentHistory.count({
        where: { userId: session.id, type: "mentor_chat", created_at: { gte: startOfDay } },
      });
      if (used >= env.ai.quotas.mentor) {
        return fail("Daily mentor quota reached. Upgrade for unlimited chats.", 429);
      }
    }

    let reply = "I couldn't reach the AI service right now. Try again in a moment - your progress is saved.";
    let source = "offline";
    const history = Array.isArray(body?.history) ? body.history.slice(-10) : [];
    const prompt = [...history.map((h: { role?: string; content?: string }) => `${h.role ?? "user"}: ${h.content ?? ""}`), `user: ${message}`].join("\n");
    const text = await generateContent([{ text: `You are a concise, encouraging career mentor.\n${prompt}` }]);
    if (text) {
      reply = text.slice(0, 4000);
       source = "puter";
    }

    await prisma.contentHistory.create({
      data: {
        userId: session.id,
        type: "mentor_chat",
        input: { message: message.slice(0, 2000) },
        output: reply.slice(0, 10000),
      },
    }).catch(() => {});

    return ok({ reply, source, offline: source === "offline" });
  } catch (e) {
    return prismaError(e);
  }
}
