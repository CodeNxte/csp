import { z } from "zod";

/**
 * Request validation schemas - TypeScript port of server/src/middleware/validate.js.
 * Identical rules/messages so request/response behavior does not change.
 */
export const schemas = {
  register: z.object({
    name: z.string().min(2, "Name must be at least 2 characters").max(100, "Name must be under 100 characters"),
    email: z.string().email("Invalid email address").max(255),
    password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password too long"),
    username: z.string().min(3, "Username must be at least 3 characters").max(50).optional(),
    target_role: z.string().max(100).optional(),
  }),
  login: z.object({
    email: z.string().email("Invalid email address").max(255),
    password: z.string().min(1, "Password is required").max(128),
  }),
  otpRequest: z.object({
    email: z.string().email("Invalid email address").max(255),
    type: z.enum(["email_verification", "password_reset"]).default("email_verification"),
  }),
  otpVerify: z.object({
    email: z.string().email("Invalid email address").max(255),
    otp: z.string().regex(/^\d{6}$/, "OTP must be a 6-digit code"),
    type: z.enum(["email_verification", "password_reset"]).default("email_verification"),
  }),
  profileUpdate: z.object({
    name: z.string().min(2).max(100).optional(),
    bio: z.string().max(2000).optional(),
    target_role: z.string().max(100).optional(),
    targetRole: z.string().max(100).optional(),
    current_skills: z
      .union([
        z.array(z.string().min(1).max(100)),
        z.array(
          z.object({
            name: z.string().min(1).max(100),
            level: z.string().max(30).optional().nullable(),
          }),
        ),
      ])
      .optional(),
    existingSkills: z
      .union([
        z.array(z.string().min(1).max(100)),
        z.array(
          z.object({
            name: z.string().min(1).max(100),
            level: z.string().max(30).optional().nullable(),
          }),
        ),
      ])
      .optional(),
    skills: z
      .union([
        z.array(z.string().min(1).max(100)),
        z.array(
          z.object({
            name: z.string().min(1).max(100),
            level: z.string().max(30).optional().nullable(),
          }),
        ),
      ])
      .optional(),
    phone: z.string().max(20).optional(),
    location: z.string().max(200).optional(),
    education_status: z.string().max(100).optional(),
    degree: z.string().max(100).optional(),
    college: z.string().max(200).optional(),
    graduation_year: z.coerce.number().int().min(1950).max(2040).optional().nullable(),
    linkedin_url: z.string().url("Invalid URL").max(500).optional().or(z.literal("")),
    github_url: z.string().max(500).optional().or(z.literal("")),
    profile_image: z.string().url("Invalid URL").max(500).optional().or(z.literal("")),
    username: z.string().min(3).max(50).optional(),
  }),
  forgotPassword: z.object({ email: z.string().email("Invalid email address").max(255) }),
  resetPassword: z.object({
    newPassword: z.string().min(8, "Password must be at least 8 characters").max(128),
  }),
  refresh: z.object({ refreshToken: z.string().min(1, "Refresh token is required") }),
  pagination: z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().max(200).optional(),
  }),
};

export function formatZodError(err: z.ZodError) {
  return err.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
}
