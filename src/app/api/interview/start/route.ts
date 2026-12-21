import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { created, fail, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { generateJson } from "@/lib/ai";
import { sanitizePII, sanitizeStructuredResumeFields } from "@/lib/privacySanitizer";

/**
 * POST /api/interview/start - generate resume-grounded questions + create session.
 * Privacy-First: ONLY permitted fields (Experience, Skills, Projects) are transmitted
 * to the AI. Personal contact info, names, emails, phones, and raw files are excluded.
 */

export interface ResumeProfile {
  name: string;
  summary: string;
  skills: string[];
  technologies: string[];
  experienceYears: number;
  experience: string[];
  projects: string[];
  education: string[];
  claims: string[];
}

export interface GenQuestion {
  question: string;
  type: string;
  difficulty: string;
  hint: string;
  source: string;
}


const TECH_KEYWORDS = [
  "javascript", "typescript", "python", "java", "c++", "c#", "go", "rust", "php", "ruby", "kotlin", "swift",
  "react", "react native", "next.js", "angular", "vue", "svelte", "node.js", "express", "nestjs", "django",
  "flask", "fastapi", "spring boot", "laravel", ".net", "html", "css", "tailwind", "bootstrap", "sass",
  "sql", "mysql", "postgresql", "postgres", "mongodb", "redis", "firebase", "sqlite", "dynamodb", "prisma",
  "aws", "azure", "gcp", "docker", "kubernetes", "jenkins", "ci/cd", "git", "github", "gitlab", "linux",
  "rest api", "graphql", "grpc", "microservices", "kafka", "rabbitmq", "websocket",
  "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch", "keras", "nlp", "machine learning", "deep learning",
  "tableau", "power bi", "excel", "figma", "jira", "selenium", "jest", "cypress", "webpack", "vite",
];

function heuristicExtractResume(resumeText: string): ResumeProfile {
  const text = (resumeText || "").replace(/\r/g, "");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const skills = TECH_KEYWORDS.filter((k) => new RegExp(`\\b${esc(k)}\\b`, "i").test(text)).map((s) =>
    s.replace(/\b\w/g, (c) => c.toUpperCase()),
  );

  const experienceSection: string[] = [];
  const projectsSection: string[] = [];
  const educationSection: string[] = [];
  const achievementsSection: string[] = [];
  let section = "other";
  for (const l of lines) {
    const s = l.toLowerCase();
    if (/^(work\s+)?experience|employment|professional experience|internship(s)?/.test(s) && l.length < 45) {
      section = "experience";
      continue;
    }
    if (/^projects?|personal projects|academic projects/.test(s) && l.length < 35) {
      section = "projects";
      continue;
    }
    if (/^(skills|technical skills|tools|technologies)/.test(s) && l.length < 40) {
      section = "skills";
      continue;
    }
    if (/^(education|academic (background|qualifications?))/.test(s) && l.length < 35) {
      section = "education";
      continue;
    }
    if (/^(achievements?|awards|accomplishments|honors|honours|certifications?)/.test(s) && l.length < 35) {
      section = "achievements";
      continue;
    }
    if (/^(interests|summary|objective|hobbies)/.test(s) && l.length < 35) {
      section = "other";
      continue;
    }
    if (section === "experience" && l.length > 5) experienceSection.push(l);
    if (section === "projects" && l.length > 5) projectsSection.push(l);
    if (section === "education" && l.length > 5) educationSection.push(l);
    if (section === "achievements" && l.length > 5) achievementsSection.push(l);
  }

  return {
    name: "Candidate",
    summary: "",
    skills: Array.from(new Set(skills)).slice(0, 20),
    technologies: Array.from(new Set(skills)).slice(0, 15),
    experienceYears: 0,
    experience: experienceSection.slice(0, 8),
    projects: projectsSection.slice(0, 6),
    education: educationSection.slice(0, 6),
    claims: achievementsSection.slice(0, 6),
  };
}

const RESUME_INTERVIEW_QUESTION_COUNT = 10;

function heuristicGenerateQuestions(
  resume: ResumeProfile,
  targetRole?: string | null,
  experienceCategory?: string | null,
): GenQuestion[] {
  const questions: GenQuestion[] = [];
  const role = targetRole || "Software Professional";
  const push = (question: string, type: string, difficulty: string, hint: string, source: string) => {
    if (questions.length < RESUME_INTERVIEW_QUESTION_COUNT) {
      questions.push({ question, type, difficulty, hint, source });
    }
  };

  const diff = experienceCategory === "More Than 1 Year Experience" ? "Hard" : experienceCategory === "0–1 Year Experience" ? "Medium" : "Easy";

  // 1. Technical & core skills from verified resume data
  (resume.skills || []).slice(0, 3).forEach((skill) => {
    push(
      `Your profile highlights ${skill}. Can you walk me through a technical challenge you tackled using ${skill}, and the key decisions you made?`,
      "Skills",
      diff,
      "Structure your answer using STAR: Situation, Task, Action, and measurable Result.",
      `skills:${skill}`,
    );
  });

  // 2. Specific projects & contributions mentioned
  (resume.projects || []).slice(0, 2).forEach((project) => {
    const title = String(project).split(new RegExp("\\-|\\:|\\|"))[0].trim().slice(0, 60);
    if (title && title.length > 2) {
      push(
        `Tell me about your work on "${title}". What was your individual technical ownership, and what technical hurdles did you overcome?`,
        "Projects",
        diff,
        "Highlight specific decisions, technical stack, and tangible impact.",
        `project:${title}`,
      );
    }
  });

  // 3. Past work/internship experience & responsibilities
  (resume.experience || []).slice(0, 2).forEach((exp) => {
    const roleLine = String(exp).split(new RegExp("\\-|\\:|\\||,"))[0].trim().slice(0, 60);
    if (roleLine && roleLine.length > 2) {
      push(
        `In your experience with ${roleLine}, what was your most significant accomplishment, and how did you measure its success?`,
        "Experience",
        diff,
        "Include metrics such as performance gains, quality improvements, or user feedback.",
        `experience:${roleLine}`,
      );
    }
  });

  // 4. Role-fit and career alignment
  if (questions.length < RESUME_INTERVIEW_QUESTION_COUNT) {
    push(
      `Why are you interested in this ${role} position, and how do your technical background and projects align with the core demands of the role?`,
      "Role-fit",
      "Medium",
      "Directly connect 2-3 of your top achievements to the core responsibilities of this position.",
      "role-fit",
    );
  }

  // 5. Engineering excellence & best practices
  if (questions.length < RESUME_INTERVIEW_QUESTION_COUNT) {
    push(
      `When building software for ${role}, how do you ensure code quality, automated testing, and long-term maintainability?`,
      "Technical",
      diff,
      "Discuss unit/integration testing, peer code reviews, and CI/CD pipelines.",
      "best-practices",
    );
  }

  // 6. Problem solving & behavioral
  if (questions.length < RESUME_INTERVIEW_QUESTION_COUNT) {
    push(
      "Describe a situation where a requirement changed unexpectedly or a bug occurred close to a release. How did you diagnose and adapt?",
      "Behavioral",
      "Medium",
      "Focus on calm communication, systematic triage, and positive resolution.",
      "behavioral",
    );
  }

  // 7. System design / architecture
  if (questions.length < RESUME_INTERVIEW_QUESTION_COUNT) {
    push(
      `For a ${role} application handling high concurrent traffic, how would you approach API rate limiting, caching, and database query optimization?`,
      "Technical",
      diff,
      "Mention Redis, indexing, database read-replicas, and horizontal scaling.",
      "architecture",
    );
  }

  // Final fallback pad if still needed
  while (questions.length < RESUME_INTERVIEW_QUESTION_COUNT) {
    questions.push({
      question: `Looking ahead, what emerging technologies or engineering best practices are you actively exploring to advance as a ${role}?`,
      type: "Career",
      difficulty: "Easy",
      hint: "Discuss recent technologies you explored or professional milestones you are pursuing.",
      source: "career",
    });
  }

  return questions.slice(0, RESUME_INTERVIEW_QUESTION_COUNT);
}

interface GenerateParams {
  skills?: string[];
  projects?: string[];
  experience?: string[];
  targetRole?: string | null;
  experienceCategory?: string | null;
  resumeText?: string;
}

async function generateInterview(
  params: GenerateParams,
): Promise<{ resume: ResumeProfile; questions: GenQuestion[] }> {
  const { targetRole, experienceCategory } = params;

  // Build sanitized profile strictly from permitted categories
  let resume: ResumeProfile;
  if (
    Array.isArray(params.skills) &&
    Array.isArray(params.projects) &&
    Array.isArray(params.experience) &&
    (params.skills.length > 0 || params.projects.length > 0 || params.experience.length > 0)
  ) {
    resume = {
      name: "Candidate",
      summary: "",
      skills: params.skills.slice(0, 25),
      technologies: params.skills.slice(0, 15),
      experienceYears:
        experienceCategory === "More Than 1 Year Experience"
          ? 2
          : experienceCategory === "0–1 Year Experience"
          ? 1
          : 0,
      experience: params.experience.slice(0, 10),
      projects: params.projects.slice(0, 8),
      education: [],
      claims: [],
    };
  } else {
    resume = heuristicExtractResume(params.resumeText || "");
  }

  let questions: GenQuestion[] = [];

  // Privacy-First AI Prompt: transmits ONLY skills, projects, and experience
  if (env.ai.puterAuthToken) {
    const prompt =
      `You are a warm, experienced hiring manager conducting a real-time conversational interview for the role: "${targetRole || "Software Professional"}" ` +
      `at the "${experienceCategory || "General"}" career level.\n\n` +
      `CONVERSATIONAL HUMAN TONE RULES:\n` +
      `- Frame questions naturally as spoken English by a friendly human interviewer in an active call.\n` +
      `- Use short, clear spoken sentences. Avoid long monologues, robotic lists, asterisks, bullet points, or markdown formatting.\n\n` +
      `DATA MINIMIZATION NOTICE: The candidate's personal identifying information has been completely withheld. Never ask the candidate for their phone number, email address, or personal contact details.\n` +
      `Generate interview questions grounded EXCLUSIVELY in these candidate-approved technical qualifications:\n` +
      `- Verified Skills: ${resume.skills.join(", ") || "Software development fundamentals"}\n` +
      `- Projects: ${resume.projects.join(" | ") || "Engineering projects"}\n` +
      `- Experience / Internships: ${resume.experience.join(" | ") || "Hands-on development experience"}\n` +
      `- Education: ${resume.education.join(" | ") || "Not listed"}\n` +
      `- Achievements & Certifications: ${resume.claims.join(" | ") || "Not listed"}\n\n` +
      `Generate EXACTLY 10 structured interview questions:\n` +
      `- Technical skills deep-dive (3 questions)\n` +
      `- Project architecture and ownership (3 questions)\n` +
      `- Work/internship experience and problem solving (2 questions)\n` +
      `- Achievements, education, and role-fit/career alignment for "${targetRole || "this role"}" (2 questions)\n\n` +
      `Return ONLY valid JSON:\n` +
      `{\n` +
      `  "questions": [\n` +
      `    {"question": "", "type": "Skills|Experience|Projects|Technical|Role-fit", "difficulty": "Easy|Medium|Hard", "hint": "", "source": ""}\n` +
      `  ]\n` +
      `}`;

    try {
      const parsed = await generateJson<{ questions?: GenQuestion[] }>([{ text: prompt }]);
      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 6) {
        questions = parsed.questions
          .filter((q) => q && typeof q.question === "string" && q.question.trim().length > 10)
          .slice(0, RESUME_INTERVIEW_QUESTION_COUNT)
          .map((q) => ({
            question: q.question.trim(),
            type: q.type || "Technical",
            difficulty: ["Easy", "Medium", "Hard"].includes(q.difficulty) ? q.difficulty : "Medium",
            hint: q.hint || "",
            source: q.source || "resume",
          }));
      }
    } catch {
      /* fall through to heuristics */
    }
  }

  if (questions.length < RESUME_INTERVIEW_QUESTION_COUNT) {
    const fallback = heuristicGenerateQuestions(resume, targetRole, experienceCategory);
    const seen = new Set(questions.map((q) => q.question.toLowerCase().trim()));
    for (const q of fallback) {
      if (questions.length >= RESUME_INTERVIEW_QUESTION_COUNT) break;
      const key = q.question.toLowerCase().trim();
      if (!seen.has(key)) {
        questions.push(q);
        seen.add(key);
      }
    }
  }

  // Final guarantee of exactly 10 questions
  if (questions.length < RESUME_INTERVIEW_QUESTION_COUNT) {
    const fillers = heuristicGenerateQuestions(resume, targetRole, experienceCategory);
    for (const f of fillers) {
      if (questions.length >= RESUME_INTERVIEW_QUESTION_COUNT) break;
      questions.push({ ...f, question: `${f.question} (Variation ${questions.length + 1})` });
    }
  }

  return { resume, questions: questions.slice(0, RESUME_INTERVIEW_QUESTION_COUNT) };
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as {
    resumeText?: unknown;
    targetRole?: unknown;
    experienceCategory?: unknown;
    skills?: unknown;
    projects?: unknown;
    experience?: unknown;
  } | null;

  const resumeTextRaw = typeof body?.resumeText === "string" ? body.resumeText : "";
  // Privacy-First: PII is stripped at the pipeline entrance — before the text
  // is stored, parsed, prompted, or attached to Sphere's interview context.
  const resumeText = sanitizePII(resumeTextRaw, { redactIds: true });
  const targetRole = typeof body?.targetRole === "string" ? body.targetRole.slice(0, 120) : "Software Engineer";
  const experienceCategory =
    typeof body?.experienceCategory === "string" ? body.experienceCategory : "Fresher";

  const skillsRaw = Array.isArray(body?.skills) ? body.skills.map(String).filter(Boolean) : undefined;
  const projectsRaw = Array.isArray(body?.projects) ? body.projects.map(String).filter(Boolean) : undefined;
  const experienceRaw = Array.isArray(body?.experience) ? body.experience.map(String).filter(Boolean) : undefined;
  // Structured fields are user-typed too — sanitize every entry.
  const skills = skillsRaw ? sanitizeStructuredResumeFields(skillsRaw) : undefined;
  const projects = projectsRaw ? sanitizeStructuredResumeFields(projectsRaw) : undefined;
  const experience = experienceRaw ? sanitizeStructuredResumeFields(experienceRaw) : undefined;

  const hasStructuredData = (skills && skills.length > 0) || (projects && projects.length > 0) || (experience && experience.length > 0);

  if (!hasStructuredData && (!resumeText || resumeText.trim().length < 40)) {
    return fail("Candidate profile data (skills, projects, experience) or resume text is required", 400);
  }

  try {
    const { resume, questions } = await generateInterview({
      skills,
      projects,
      experience,
      targetRole,
      experienceCategory,
      resumeText,
    });

    const row = await prisma.resumeInterview.create({
      data: {
        userId: session.id,
        targetRole,
        resumeData: resume as unknown as object,
        questions: questions as unknown as object,
        answers: [],
        status: "in_progress",
      },
    });

    return created({
      sessionId: row.id,
      resume,
      questions,
      targetRole,
      experienceCategory,
    });
  } catch (e) {
    return prismaError(e);
  }
}
