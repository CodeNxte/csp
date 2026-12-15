/** Authentication and session domain types. */

/** Roles that grant administrative access. Mirrors ADMIN_ROLES in auth-store. */
export const ADMIN_ROLES = ["admin", "super_admin", "content_admin"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export type UserRole = AdminRole | "user";

/** Re-exported shape of the authenticated user the API returns. */
export type { AuthUser, LoginCredentials, RegisterPayload, SessionPayload } from "@/services/auth.service";
