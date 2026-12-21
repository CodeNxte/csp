import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import * as fs from "node:fs/promises";
import * as path from "node:path";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/gif", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

function detectType(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  if (buf[0] === 0x47 && buf[15] === 0x49 && buf[16] === 0x46) {
    const v = buf.toString("ascii", 5, 6);
    return v === "87a" || v === "89a" ? "image/gif" : null;
  }
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42) {
    return "image/webp";
  }
  return null;
}

function sanitizeSvg(xml: string): string {
  const disallowed: Record<string, string> = {
    "javascript:": "",
    "onload=": "",
    "onerror=": "",
    "onclick=": "",
    "onmouseover=": "",
    "onclick": "",
  };
  let clean = xml.replace(/<script\b[^>]*>.*?<\/script>/gi, "");
  for (const [bad, good] of Object.entries(disallowed)) {
    clean = clean.split(bad).join(good);
  }
  return clean;
}

// Minimal PNG dimension reader (IHDR chunk)
function pngDimensions(buf: Buffer): { w: number; h: number } | null {
  if (buf.length < 24 || buf[0] !== 0x89 || buf[1] !== 0x50 || buf[2] !== 0x4e || buf[3] !== 0x47) return null;
  const ihdrLen = buf.readUInt32BE(8);
  if (ihdrLen !== 7 || buf[12] !== 0x49 || buf[13] !== 0x48 || buf[14] !== 0x44 || buf[15] !== 0x52) return null;
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  return { w, h };
}

/**
 * POST /api/resume/:id/image - upload a photo for the resume.
 *
 * Accepts multipart/form-data with field `file`. Validates type via magic
 * bytes, enforces a 5MB cap, and stores the image under the configured
 * upload directory. The photo is NOT auto-resized (no image-processing
 * dependency is installed) - clients should downscale before upload.
 * Returns a relative URL the resume builder stores in `personal.photoUrl`.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  const resume = await prisma.resume.findFirst({
    where: { id, userId: session.id },
    select: { id: true },
  });
  if (!resume) return notFound("Resume not found");

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("No file uploaded", 400);
  if (file.size > MAX_BYTES) return fail(`File too large (max ${MAX_BYTES / 1024 / 1024}MB)`, 400);

  let buf = Buffer.from(await file.arrayBuffer());
  const detected = detectType(buf);
  if (!detected || !ALLOWED_TYPES.has(detected)) {
    return fail("Invalid image file. Supported types: JPEG, PNG, GIF, WebP.", 400);
  }

  // For PNGs, verify dimensions (reject absurd sizes).
  if (detected === "image/png") {
    const dims = pngDimensions(buf);
    if (dims && (dims.w > 5000 || dims.h > 5000)) {
      return fail("Image dimensions too large (max 5000x5000).", 400);
    }
  }

  // For SVG-as-text (data URL or text content), sanitize and reject script.
  // (SVG files should be sent as image/svg+xml but many clients send text.)
  if (file.type === "image/svg+xml" || (file.name && file.name.endsWith(".svg"))) {
    const text = buf.toString("utf8");
    if (!text.startsWith("<?xml") && !text.startsWith("<svg") && !text.trim().startsWith("<")) {
      return fail("Invalid SVG file.", 400);
    }
    const clean = sanitizeSvg(text);
    buf = Buffer.from(clean, "utf8");  }

  try {
    const uploadDir = path.resolve(process.cwd(), "public/uploads");
    await fs.mkdir(uploadDir, { recursive: true });
    const ext = path.extname(file.name || "").toLowerCase() || `.${detected.replace("image/", "")}`;
    const safeName = `${resume.id}_${Date.now()}${ext}`;
    const safePath = path.join(uploadDir, safeName);
    await fs.writeFile(safePath, buf, { mode: 0o644 });

    const url = `/uploads/${safeName}`;
    return ok({ url, filename: safeName, size: buf.length, type: detected });
  } catch {
    return fail("Failed to save image.", 500);
  }
}

/**
 * DELETE /api/resume/:id/image - remove an uploaded photo.
 * The URL to delete is sent in the body as `{ url }`.
 */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  const resume = await prisma.resume.findFirst({
    where: { id, userId: session.id },
    select: { id: true },
  });
  if (!resume) return notFound("Resume not found");

  const body = (await req.json().catch(() => null)) as { url?: string } | null;
  const url = typeof body?.url === "string" ? body.url : "";
  if (!url.startsWith("/uploads/")) return fail("Invalid image URL.", 400);

  try {
    const uploadDir = path.resolve(process.cwd(), "public/uploads");
    const relPath = url.replace(/^\/uploads\//, "");
    const safePath = path.resolve(uploadDir, relPath);
    if (!safePath.startsWith(uploadDir)) return fail("Invalid image path.", 400);
    await fs.unlink(safePath).catch(() => { /* ignore if not exists */ });
    return ok({ deleted: url });
  } catch {
    return fail("Failed to delete image.", 500);
  }
}
