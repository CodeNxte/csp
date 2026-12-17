import { revalidatePath } from "next/cache";

export function safeRevalidatePaths(paths: string[]) {
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {
      // ignore outside Next.js request context
    }
  }
}
