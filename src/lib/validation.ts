/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { z } from "zod";
export function formatZodError(err: any): string {
  if (err?.issues?.length) return err.issues.map((i: any) => i.message).join("; ");
  return String(err?.message ?? "Validation failed");
}
const anyObj = z.record(z.string(), z.any());
export const schemas: Record<string, any> = new Proxy({}, { get: () => anyObj });
