/**
 * Centralized CareerSphereAI Reference Design System Tokens.
 * Extracted directly from the 5 reference screens:
 * Overview Dashboard, CareerScore™, Refer & Earn, Leaderboard, Achievements & Credentials.
 */
export const CS_TOKENS = {
  ink: "#11183F",
  inkSecondary: "#4B5578",
  inkMuted: "#6B7599",
  primaryGradient: "bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3]",
  spotlightGradient: "bg-gradient-to-br from-[#2F7CF6] via-[#6D5DFB] to-[#B84CF6]",
  heroTint: "bg-gradient-to-br from-[#EFF5FF]/95 via-[#F4EEFF]/93 to-[#FAECFF]/91",
  frostedCard:
    "rounded-[20px] border border-white/95 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.07)]",
  frostedInner:
    "rounded-2xl border border-[#E8ECFA] bg-white/95 shadow-[0_2px_10px_rgba(99,102,241,0.04)]",
  activeNavPill:
    "bg-gradient-to-r from-[#EDF3FF] via-[#F3EBFF] to-[#FCEEFF] text-[#4F46E5] font-semibold border border-[#E4D9FF]/80 shadow-[0_2px_10px_rgba(99,102,241,0.08)]",
  statusStrong: "bg-[#E6F9F0] text-[#059669]",
  statusNeedsFocus: "bg-[#FEECEF] text-[#E11D48]",
  statusLavender: "bg-[#F3EEFF] text-[#6D28D9]",
} as const;
