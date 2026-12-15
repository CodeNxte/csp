"use client";

import { http } from "@/lib/http";

/** Authenticated user as returned by the API (password never included). */
export interface AuthUser {
  id: number;
  email: string;
  name: string;
  username: string;
  role: string;
  planId: string;
  verified: boolean;
  suspended: boolean;
  banned: boolean;
  onboarded?: boolean;
  isProfileComplete?: boolean;
  is_profile_complete?: boolean;
  xp?: number;
  streak?: number;
  createdAt?: string;
  avatarUrl?: string | null;
  [key: string]: unknown;
}

/**
 * Session responses carry the user only. Access/refresh tokens are set as
 * httpOnly cookies by the server and are never exposed to JavaScript.
 */
export interface SessionPayload {
  user: AuthUser;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  username?: string;
  target_role?: string;
}

export type OtpType =
  | "verify"
  | "login"
  | "reset"
  | "change_email"
  | "email_verification"
  | "password_reset";

export interface ProfilePayload {
  [key: string]: unknown;
}

export const authService = {
  login: (credentials: LoginCredentials) =>
    http.post<SessionPayload>("/api/auth/login", credentials, { skipAuthRedirect: true }),

  register: (payload: RegisterPayload) =>
    http.post<{ email: string; message?: string; verificationRequired: boolean; emailDeliveryFailed?: boolean }>("/api/auth/register", payload, {
      skipAuthRedirect: true,
    }),

  logout: () => http.post<null>("/api/auth/logout"),

  getProfile: () => http.get<{ user: AuthUser } | AuthUser>("/api/auth/me"),

  getProfileStatus: () =>
    http.get<{ completed: boolean; missing: string[]; percent: number }>("/api/auth/profile-status"),

  updateProfile: (payload: ProfilePayload) => http.patch<AuthUser>("/api/auth/profile", payload),

  /**
   * Parse an uploaded resume for profile auto-fill (review-only). Scanned
   * PDFs transparently poll the server OCR job and resubmit the recovered
   * text — ProfileTab stays untouched.
   */
  parseProfileResume: async (file: File): Promise<ProfilePayload> => {
    const form = new FormData();
    form.append("resume", file);
    type ParseResponse = ProfilePayload & { status?: string; jobId?: string };

    const first = await http.post<ParseResponse>("/api/auth/profile/parse-resume", form);
    const body = first as unknown as ParseResponse;
    if (body?.status !== "processing" || !body?.jobId) return first;

    const deadline = Date.now() + 90_000;
    let job: { status?: string; text?: string; error?: string } | undefined;
    for (;;) {
      job = await http.get<typeof job>(`/api/documents/jobs/${body.jobId}`);
      if (job?.status === "done" || job?.status === "error") break;
      if (Date.now() >= deadline) {
        throw new Error("Document processing is taking longer than expected. Try again shortly.");
      }
      await new Promise((resolve) => setTimeout(resolve, 1_500));
    }
    if (job?.status === "error" || !job?.text || job.text.trim().length < 40) {
      throw new Error(
        job?.error && job.status === "error"
          ? job.error
          : "OCR could not recover readable text from this scanned PDF.",
      );
    }
    const resubmit = new FormData();
    resubmit.append("resumeText", job.text);
    return http.post<ProfilePayload>("/api/auth/profile/parse-resume", resubmit);
  },

  requestOtp: (email: string, type: OtpType = "verify") =>
    http.post<{ emailDeliveryFailed?: boolean; message?: string } | null>(
      "/api/auth/otp/request",
      { email, type },
      { skipAuthRedirect: true },
    ),

  verifyOtp: (email: string, otp: string, type: OtpType = "verify") =>
    http.post<SessionPayload>("/api/auth/otp/verify", { email, otp, type }, {
      skipAuthRedirect: true,
    }),

  forgotPassword: (email: string) =>
    http.post<null>("/api/auth/forgot-password", { email }, { skipAuthRedirect: true }),

  resetPassword: (token: string, newPassword: string) =>
    http.post<null>(`/api/auth/reset-password/${encodeURIComponent(token)}`, { newPassword }, {
      skipAuthRedirect: true,
    }),

  refreshSession: () =>
    http.post<SessionPayload>("/api/auth/refresh", {}, { skipAuthRedirect: true }),

  verifyEmail: (token: string) =>
    http.get<{ message: string }>(`/api/auth/verify/${encodeURIComponent(token)}`, {
      skipAuthRedirect: true,
    }),

  resendVerification: (email: string) =>
    http.post<null>("/api/auth/resend-verification", { email }, { skipAuthRedirect: true }),

  changePassword: (payload: { currentPassword?: string; newPassword: string; otp?: string }) =>
    http.post<{ message: string }>("/api/auth/password/change", payload),
};

export default authService;
