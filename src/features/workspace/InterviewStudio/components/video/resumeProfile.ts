"use client";
/**
 * Client-side ResumeProfile builder.
 * Backend /parse returns raw text; this normalizes it into the
 * ResumeProfile contract from the spec so the room can cite it
 * without a backend schema change.
 */

/** One project extracted from the resume text. */
export interface ResumeProject {
  name: string;
  stack: string[];
  bulletClaims: string[];
}

/** One role line extracted from the resume text. */
export interface ResumeExperience {
  title: string;
  org: string;
  tenure: string;
  highlights: string[];
}

/** How much of the text was usable. */
export type ParseConfidence = 'high' | 'medium' | 'low';

/** The profile contract consumed by the interview room. */
export interface ResumeProfile {
  skills: string[];
  projects: ResumeProject[];
  experience: ResumeExperience[];
  education: string[];
  tenureSignal: string;
  claimsWithMetrics: string[];
  parseConfidence: ParseConfidence;
  rawCharCount: number;
  fileName: string;
}

/** Metadata about the uploaded file, when known. */
export interface ResumeMeta {
  fileName?: string;
  name?: string;
}

const SKILL_LEXICON = [
  'React', 'Angular', 'Vue', 'Next.js', 'Node.js', 'Express', 'TypeScript', 'JavaScript',
  'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring', 'Go', 'Rust',
  'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'GraphQL', 'REST',
  'Docker', 'Kubernetes', 'AWS', 'GCP', 'Azure', 'CI/CD', 'Git',
  'TensorFlow', 'PyTorch', 'scikit-learn', 'Pandas', 'NumPy',
  'SQL', 'NoSQL', 'Kafka', 'RabbitMQ', 'Nginx', 'Linux',
  'HTML', 'CSS', 'Tailwind', 'Redux', 'Zustand', 'Jest', 'Cypress', 'Playwright',
  'Figma', 'Agile', 'Scrum', 'Jira', 'Machine Learning', 'Data Analysis',
];

export function buildResumeProfile(resumeText = '', resumeMeta: ResumeMeta = {}): ResumeProfile {
  const text = String(resumeText || '');
  const lower = text.toLowerCase();

  const skills = SKILL_LEXICON.filter((s) => lower.includes(s.toLowerCase()));

  // Naive project extraction: lines with project-ish markers
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const projects: ResumeProject[] = [];
  let current: ResumeProject | null = null;
  for (const line of lines) {
    if (/^(project|projects)\b/i.test(line) || (/^[A-Z][\w\s-]{3,40}[–|:-]/.test(line) && /(react|node|python|app|system|platform|api|dashboard)/i.test(line))) {
      if (current) projects.push(current);
      current = { name: line.slice(0, 80), stack: [], bulletClaims: [] };
    } else if (current && /^([•\-*]|\d+\.)/.test(line)) {
      current.bulletClaims.push(line.replace(/^([•\-*]|\d+\.)\s*/, '').slice(0, 220));
      for (const s of SKILL_LEXICON) {
        if (line.toLowerCase().includes(s.toLowerCase()) && !current.stack.includes(s)) current.stack.push(s);
      }
    }
  }
  if (current) projects.push(current);

  const claimsWithMetrics = lines
    .filter((l) => /(\d+\s?%|\d+x|\b\d+\s?(ms|s|users|requests|revenue|sales)\b|reduced|improved|increased|scaled|cut|saved)/i.test(l))
    .slice(0, 8)
    .map((l) => l.slice(0, 180));

  const experience: ResumeExperience[] = [];
  const expLines = lines.filter((l) => /(intern|engineer|developer|analyst|manager|associate|trainee|lead)\b/i.test(l)).slice(0, 5);
  for (const l of expLines) {
    const m = l.match(/(.+?)\s(?:at|@|,|-|-)\s(.+)/);
    experience.push({
      title: (m ? m[1] : l).slice(0, 80),
      org: (m ? m[2] : '').slice(0, 80),
      tenure: '',
      highlights: [],
    });
  }

  const education = lines.filter((l) => /(b\.?tech|m\.?tech|bachelor|master|mba|bca|mca|university|college|degree|ph\.?d)/i.test(l)).slice(0, 4);

  const parseConfidence: ParseConfidence = text.length > 1500 ? 'high' : text.length > 400 ? 'medium' : 'low';

  return {
    skills,
    projects: projects.slice(0, 6),
    experience,
    education,
    tenureSignal: experience.length ? `${experience.length} role(s) listed` : '',
    claimsWithMetrics,
    parseConfidence,
    rawCharCount: text.length,
    fileName: resumeMeta.fileName || resumeMeta.name || '',
  };
}

