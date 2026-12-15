import { revalidatePath, revalidateTag } from "next/cache";

/**
 * CareerSphereAI - Safe Cache Revalidation Utilities
 *
 * Provides safe revalidation helpers that trigger Next.js cache purging
 * in real HTTP server request lifecycles without throwing when invoked
 * within unit test runners (e.g. node:test or Vitest) where Next.js
 * AsyncLocalStorage static generation store is not active.
 */

export function safeRevalidatePath(path: string, type?: "page" | "layout"): boolean {
  try {
    revalidatePath(path, type);
    return true;
  } catch {
    // Expected in standalone Node.js test environments
    return false;
  }
}

export function safeRevalidatePaths(paths: string[], type?: "page" | "layout"): void {
  for (const path of paths) {
    safeRevalidatePath(path, type);
  }
}

export function safeRevalidateTag(
  tag: string,
  profile: string | { expire?: number } = "default",
): boolean {
  try {
    revalidateTag(tag, profile);
    return true;
  } catch {
    // Expected in standalone Node.js test environments
    return false;
  }
}
