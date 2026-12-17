export interface DefaultEmailTemplate {
  key: string;
  name: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  description: string;
  variables: string[];
  status: "active" | "draft";
}

export const DEFAULT_EMAIL_TEMPLATES_LIST: DefaultEmailTemplate[] = [
  {
    key: "welcome",
    name: "Welcome to CareerSphereAI",
    subject: "Welcome to CareerSphereAI, {{name}}!",
    bodyHtml:
      "<p>Hi {{name}},</p><p>Welcome to CareerSphereAI. Start by checking your CareerScore diagnostic and unlocking your personalized Skill Engine roadmap.</p>",
    bodyText:
      "Hi {{name}}, Welcome to CareerSphereAI. Start by checking your CareerScore diagnostic and unlocking your personalized Skill Engine roadmap.",
    description: "Sent immediately after a candidate creates a new CareerSphereAI account.",
    variables: ["name", "dashboardUrl"],
    status: "active",
  },
  {
    key: "otp_verification",
    name: "Email Verification OTP",
    subject: "{{otp}} is your CareerSphereAI verification code",
    bodyHtml:
      "<p>Use verification code <strong>{{otp}}</strong> within 10 minutes to verify your CareerSphereAI email.</p>",
    bodyText: "Use verification code {{otp}} within 10 minutes to verify your CareerSphereAI email.",
    description: "One-time passcode for email verification and password reset confirmation.",
    variables: ["otp", "expiresIn"],
    status: "active",
  },
  {
    key: "password_reset",
    name: "Password Reset Link",
    subject: "Reset your CareerSphereAI password",
    bodyHtml:
      '<p>Hi {{name}},</p><p>Click <a href="{{resetUrl}}">here to reset your password</a>. This link expires in 1 hour.</p>',
    bodyText: "Hi {{name}}, use this link to reset your password (valid 1 hour): {{resetUrl}}",
    description: "Transactional password reset link with 1-hour expiry.",
    variables: ["name", "resetUrl"],
    status: "active",
  },
  {
    key: "weekly_digest",
    name: "Weekly CareerScore Digest",
    subject: "Your weekly CareerScore progress: {{careerScore}}/100",
    bodyHtml:
      "<p>Hi {{name}},</p><p>Your CareerScore is currently {{careerScore}}/100 with a {{streak}}-day streak. Keep practicing!</p>",
    bodyText:
      "Hi {{name}}, your CareerScore is currently {{careerScore}}/100 with a {{streak}}-day streak. Keep practicing!",
    description: "Weekly readiness summary with CareerScore delta and streak highlights.",
    variables: ["name", "careerScore", "streak"],
    status: "active",
  },
];
