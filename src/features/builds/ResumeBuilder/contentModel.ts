export interface ResumeExperienceEntry {
  id: string;
  role: string;
  company: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  current?: boolean;
  bullets: string[];
}

export interface ResumeProjectEntry {
  id: string;
  name: string;
  role?: string;
  techStack?: string[];
  link?: string;
  bullets: string[];
}

export interface ResumeEducationEntry {
  id: string;
  degree: string;
  institution: string;
  year?: string;
  gpa?: string;
}

export interface ResumeContent {
  personalInfo?: {
    fullName?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
    portfolio?: string;
    headline?: string;
  };
  summary?: string;
  skills?: string[];
  experience?: ResumeExperienceEntry[];
  projects?: ResumeProjectEntry[];
  education?: ResumeEducationEntry[];
  certifications?: string[];
  achievements?: string[];
  sectionOrder?: string[];
}

export const DEFAULT_RESUME_CONTENT: ResumeContent = {
  personalInfo: {
    fullName: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    github: "",
    headline: "",
  },
  summary: "",
  skills: [],
  experience: [],
  projects: [],
  education: [],
  certifications: [],
  achievements: [],
};

export function normalizeResumeContent(raw: unknown): ResumeContent {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_RESUME_CONTENT };
  const obj = raw as ResumeContent;
  return {
    personalInfo: { ...DEFAULT_RESUME_CONTENT.personalInfo, ...(obj.personalInfo ?? {}) },
    summary: typeof obj.summary === "string" ? obj.summary : "",
    skills: Array.isArray(obj.skills) ? obj.skills.map(String) : [],
    experience: Array.isArray(obj.experience) ? obj.experience : [],
    projects: Array.isArray(obj.projects) ? obj.projects : [],
    education: Array.isArray(obj.education) ? obj.education : [],
    certifications: Array.isArray(obj.certifications) ? obj.certifications.map(String) : [],
    achievements: Array.isArray(obj.achievements) ? obj.achievements.map(String) : [],
    sectionOrder: Array.isArray(obj.sectionOrder) ? obj.sectionOrder.map(String) : undefined,
  };
}
