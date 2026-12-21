import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, toIntId, unauthorized } from "@/lib/api-response";
import { PLANS } from "@/lib/game";
import { rateLimit } from "@/lib/rate-limit";

function escHtml(v: unknown): string {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function formatINR(paise: unknown): string {
  const rupees = Number(paise ?? 0) / 100;
  return `\u20B9${rupees.toLocaleString("en-IN")}`;
}

function invoiceReceiptHTML(opts: { invoice: Record<string, unknown>; userName: string; userEmail: string; planName: string; planInterval: string }): string {
  const { invoice, userName, userEmail, planName, planInterval } = opts;
  const paise = Number(invoice.amountPaise ?? 0);
  const created = invoice.created_at ? new Date(String(invoice.created_at)).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "-";
  // The invoice number is derived from the invoice id (the retired invoiceNo
  // column was never generated).
  const ref = `INV-${String(invoice.id).padStart(6, "0")}`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice ${escHtml(ref)}</title><style>
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1e293b;margin:0;padding:40px;font-size:14px;}
h1{font-size:22px;margin:0 0 4px;} .muted{color:#64748b;} table{width:100%;border-collapse:collapse;margin-top:24px;}
th,td{text-align:left;padding:10px;border-bottom:1px solid #e2e8f0;} th{font-size:12px;text-transform:uppercase;color:#64748b;}
.total{font-size:18px;font-weight:800;} .badge{display:inline-block;padding:3px 10px;border-radius:999px;background:#ecfdf5;color:#1D4ED8;font-size:12px;font-weight:700;}
</style></head><body>
<h1>CareerSphereAI - Payment Receipt</h1>
<p class="muted">Invoice ${escHtml(ref)} \u00B7 ${escHtml(created)}</p>
<p>Billed to: <strong>${escHtml(userName)}</strong>${userEmail ? ` (${escHtml(userEmail)})` : ""}</p>
<table><thead><tr><th>Description</th><th>Amount</th><th>Status</th></tr></thead><tbody>
<tr><td>${escHtml(planName)} plan - ${escHtml(planInterval)}</td><td>${formatINR(paise)}</td><td><span class="badge">${escHtml(String(invoice.status ?? "paid"))}</span></td></tr>
</tbody></table>
<p class="total">Total paid: ${formatINR(paise)} ${escHtml(String(invoice.currency ?? "INR"))}</p>
<p class="muted">Thank you for supporting CareerSphereAI.</p>
</body></html>`;
}

/** GET /api/billing/invoices/:id/receipt - printable HTML receipt (owner-scoped). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const invoiceId = toIntId((await ctx.params).id);
  if (invoiceId === null) return fail("Invalid invoice id", 400);
  try {
    const invoice = await prisma.invoice.findFirst({ where: { id: invoiceId, userId: session.id } });
    if (!invoice) return notFound("Invoice not found");
    const plan = (PLANS as Record<string, { name: string; interval: string }>)[invoice.planId];
    const html = invoiceReceiptHTML({
      invoice: invoice as unknown as Record<string, unknown>,
      userName: session.name || session.email,
      userEmail: session.email,
      planName: plan?.name ?? invoice.planId,
      planInterval: plan?.interval ?? "monthly",
    });
    return new Response(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } });
  } catch {
    return fail("Failed to load receipt", 500);
  }
}
