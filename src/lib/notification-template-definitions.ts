export interface DefaultNotificationTemplateDef {
  key: string;
  name: string;
  type: string;
  title: string;
  message: string;
  description: string;
  supportedPlaceholders: string[];
}

export const DEFAULT_NOTIFICATION_TEMPLATES: Record<string, DefaultNotificationTemplateDef> = {
  DAILY_ACTIVITY_SUMMARY: {
    key: "DAILY_ACTIVITY_SUMMARY",
    name: "Daily Activity Summary",
    type: "system",
    title: "Your Daily Activity Summary - {{date}}",
    message:
      "Yesterday you completed {{activitiesCompleted}} activities across {{practiceDuration}} minutes of practice, earning {{xpEarned}} XP. {{progressSummary}}",
    description: "Summarizes the user's previous-day activity.",
    supportedPlaceholders: [
      "{{name}}",
      "{{date}}",
      "{{activitiesCompleted}}",
      "{{practiceDuration}}",
      "{{xpEarned}}",
      "{{progressSummary}}",
    ],
  },

  AI_MENTOR_DAILY_PROGRESS: {
    key: "AI_MENTOR_DAILY_PROGRESS",
    name: "AI Mentor Daily Progress",
    type: "ai",
    title: "Daily Mentor Insight for {{name}}",
    message: "{{progressSummary}} Next recommended action: {{nextRecommendation}}",
    description: "Provide personalized progress feedback and a next-step recommendation.",
    supportedPlaceholders: [
      "{{name}}",
      "{{date}}",
      "{{progressSummary}}",
      "{{nextRecommendation}}",
    ],
  },

  SKILL_TEST_COMPLETED: {
    key: "SKILL_TEST_COMPLETED",
    name: "Skill Test Completed",
    type: "success",
    title: "Skill Test Completed: {{skillName}}",
    message:
      "Great effort, {{name}}! You completed the {{skillName}} assessment with a score of {{score}}% ({{resultStatus}}), earning {{xpEarned}} XP.",
    description: "Notify the user after a Skill Test is completed.",
    supportedPlaceholders: [
      "{{name}}",
      "{{skillName}}",
      "{{score}}",
      "{{resultStatus}}",
      "{{xpEarned}}",
    ],
  },

  ROADMAP_PROGRESS_UPDATE: {
    key: "ROADMAP_PROGRESS_UPDATE",
    name: "Roadmap Progress Update",
    type: "roadmap",
    title: "Roadmap Milestone: {{milestoneName}}",
    message:
      "Congratulations {{name}}! You advanced your {{targetRole}} roadmap: {{completedMilestones}} of {{totalMilestones}} milestones completed ({{progressPercent}}%).",
    description: "Notify the user about a real roadmap milestone or progress update.",
    supportedPlaceholders: [
      "{{name}}",
      "{{targetRole}}",
      "{{milestoneName}}",
      "{{completedMilestones}}",
      "{{totalMilestones}}",
      "{{progressPercent}}",
    ],
  },

  STREAK_REMINDER: {
    key: "STREAK_REMINDER",
    name: "Practice Streak Reminder",
    type: "warning",
    title: "Keep Your {{streakDays}}-Day Streak Alive!",
    message:
      "You're on an active streak of {{streakDays}} days, {{name}}! Complete a practice drill today to keep the momentum going.",
    description:
      "Remind users about a streak only when the existing streak system supports accurate detection.",
    supportedPlaceholders: ["{{name}}", "{{streakDays}}"],
  },

  ACHIEVEMENT_UNLOCKED: {
    key: "ACHIEVEMENT_UNLOCKED",
    name: "Achievement Unlocked",
    type: "achievement",
    title: "Achievement Unlocked: {{achievementTitle}}! 🏆",
    message:
      "Well done, {{name}}! You just unlocked the \"{{achievementTitle}}\" badge and earned +{{xpEarned}} XP.",
    description: "Notify users only when an achievement has actually been unlocked.",
    supportedPlaceholders: ["{{name}}", "{{achievementTitle}}", "{{xpEarned}}"],
  },

  WELCOME_NOTIFICATION: {
    key: "WELCOME_NOTIFICATION",
    name: "Welcome to CareerSphereAI",
    type: "system",
    title: "Welcome to CareerSphereAI, {{name}}! 🚀",
    message:
      "Your career readiness journey begins now. Start with your Target Role setup or take your first Skill Test to build your personalized learning roadmap.",
    description:
      "Welcome a newly registered or verified user according to the existing registration flow.",
    supportedPlaceholders: ["{{name}}"],
  },
};
