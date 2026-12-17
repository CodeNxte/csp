import { z } from "zod";

export function formatZodError(err: z.ZodError) {
  return err.issues.map((i) => ({
    field: i.path.join(".") || "input",
    message: i.message,
  }));
}

export const schemas = {
  login: z.object({
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
  }),
  register: z.object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters").max(80),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters").max(128),
    username: z.string().trim().min(3).max(32).optional(),
    target_role: z.string().trim().max(120).optional(),
  }),
  otpRequest: z.object({
    email: z.string().trim().email(),
    type: z.enum(["email_verification", "password_reset"]).default("email_verification"),
  }),
  otpVerify: z.object({
    email: z.string().trim().email(),
    otp: z.string().trim().min(4).max(10),
    type: z.enum(["email_verification", "password_reset"]).default("email_verification"),
  }),
  passwordChange: z.object({
    currentPassword: z.string().min(6),
    newPassword: z.string().min(8).max(128),
  }),
  forgotPassword: z.object({
    email: z.string().trim().email("Enter a valid email address"),
  }),
  resetPassword: z.object({
    newPassword: z.string().min(8, "Password must be at least 8 characters").max(128),
  }),
  refresh: z.object({
    refreshToken: z.string().min(10, "Invalid refresh token"),
  }),
  profileUpdate: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    username: z.string().trim().min(3).max(32).optional(),
    targetRole: z.string().trim().max(120).optional().nullable(),
    target_role: z.string().trim().max(120).optional().nullable(),
    bio: z.string().trim().max(600).optional().nullable(),
    location: z.string().trim().max(120).optional().nullable(),
    phone: z.string().trim().max(40).optional().nullable(),
    linkedin_url: z.string().trim().max(240).optional().nullable(),
    github_url: z.string().trim().max(240).optional().nullable(),
    education_status: z.string().trim().max(80).optional().nullable(),
    degree: z.string().trim().max(120).optional().nullable(),
    college: z.string().trim().max(160).optional().nullable(),
    graduation_year: z.coerce.number().int().min(1980).max(2035).optional().nullable(),
    profile_image: z.string().trim().max(500).optional().nullable(),
    current_skills: z.array(z.union([z.string(), z.object({ name: z.string(), level: z.string().optional().nullable() })])).optional(),
    existingSkills: z.array(z.string()).optional(),
    skills: z.array(z.union([z.string(), z.object({ name: z.string(), level: z.string().optional().nullable() })])).optional(),
  }).passthrough(),
  resumeCreate: z.object({
    title: z.string().trim().min(1).max(160).optional(),
    template: z.string().trim().max(60).optional(),
    content: z.record(z.string(), z.unknown()).optional(),
    jobDescription: z.string().optional().nullable(),
  }).passthrough(),
};
