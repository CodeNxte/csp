export type Mode = "general" | "role_based" | "history";
export type ResumeSource = "upload" | "saved";

export interface SavedResumeOption {
  id: number;
  title: string;
  atsScore: number | null;
  updatedAt: string;
  versionLabel?: string;
  textPreview: string;
}

export interface AtsIssue {
  title: string;
  category: string;
  severity: "critical" | "high" | "medium" | "low";
  section: string;
  evidence: string;
  explanation: string;
  correction: string;
  replacementText?: string;
  expectedBenefit: string;
  priority: number;
  verificationRequired: boolean;
}

export interface BulletRewrite {
  original: string;
  suggested: string;
  reason: string;
  section?: string;
}

export interface ActionPlanItem {
  step: number;
  title: string;
  description: string;
  impact: "High" | "Medium" | "Low";
  section: string;
}

export interface GeneralReportData {
  id?: number;
  analysisType: "general";
  score: number;
  categoryScores: {
    structure: { score: number; label: string; weight: number; explanation: string };
    contactInfo: { score: number; label: string; weight: number; explanation: string };
    summary: { score: number; label: string; weight: number; explanation: string };
    skills: { score: number; label: string; weight: number; explanation: string };
    experience: { score: number; label: string; weight: number; explanation: string };
    formatting: { score: number; label: string; weight: number; explanation: string };
  };
  strengths: string[];
  criticalIssues: string[];
  formattingIssues: string[];
  recommendations: AtsIssue[];
  bulletRewrites: BulletRewrite[];
  missingSkills: string[];
  actionPlan: ActionPlanItem[];
  summary: string;
  engine: string;
  fileName?: string;
  createdAt?: string;
}

export interface RoleReportData {
  id?: number;
  analysisType: "role_based";
  score: number;
  targetRole: string;
  experienceLevel: string;
  targetCompany?: string;
  hasJobDescription: boolean;
  categoryScores: {
    skillAlignment: { score: number; label: string; weight: number; explanation: string };
    keywordCoverage: { score: number; label: string; weight: number; explanation: string };
    experienceRelevance: { score: number; label: string; weight: number; explanation: string };
    educationAlignment: { score: number; label: string; weight: number; explanation: string };
    clarityAndFormat: { score: number; label: string; weight: number; explanation: string };
  };
  matchedSkills: string[];
  missingSkills: string[];
  preferredSkillsMatched: string[];
  preferredSkillsMissing: string[];
  breakdown?: {
    mustHave: { matched: string[]; missing: string[] };
    goodToHave: { matched: string[]; missing: string[] };
    coreTopics: { matched: string[]; missing: string[] };
  };
  recommendations: AtsIssue[];
  bulletRewrites: BulletRewrite[];
  actionPlan: ActionPlanItem[];
  summary: string;
  engine: string;
  fileName?: string;
  createdAt?: string;
}

export interface HistoryItem {
  id: number;
  analysisType: "general" | "role_based";
  targetRole?: string | null;
  experienceLevel?: string | null;
  targetCompany?: string | null;
  score: number;
  fileName?: string | null;
  summary?: string | null;
  createdAt: string;
}

export interface PreviewData {
  fileName: string;
  characters: number;
  wordCount: number;
  lineCount: number;
  text: string;
}
