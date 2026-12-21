import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { created, fail, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { generateJson } from "@/lib/ai";

/**
 * POST /api/mock-interview/start - dynamic experience-aware & role-grounded interview question generation.
 * Integrates backend RoleCatalog and approved InterviewQuestion bank data.
 */

export const EXPERIENCE_CATEGORIES = [
  "Fresher",
  "0–1 Year Experience",
  "More Than 1 Year Experience",
] as const;

export type ExperienceCategory = (typeof EXPERIENCE_CATEGORIES)[number];

export const MOCK_INTERVIEW_QUESTION_COUNT = 10;

export interface MockConfig {
  role: string;
  experienceCategory: ExperienceCategory;
  interviewType: string;
  tone: string;
  interviewLength: number;
  difficulty?: string; // backwards compatibility alias for experienceCategory
}

export interface StructuredMockQuestion {
  id: string;
  question: string;
  role: string;
  experienceCategory: ExperienceCategory;
  category: string;
  tips: string;
  expectedCriteria: string;
  followUpHint?: string;
  kind?: string;
}

export function normalizeExperienceCategory(raw: unknown): ExperienceCategory {
  if (typeof raw !== "string") return "Fresher";
  const trimmed = raw.trim();
  if (/fresher|entry|graduate|easy/i.test(trimmed)) return "Fresher";
  if (/0\s*[-–]\s*1|junior|<=\s*1|under\s*1|medium/i.test(trimmed)) return "0–1 Year Experience";
  if (/more\s*than|>\s*1|experienced|senior|mid|hard|expert/i.test(trimmed)) return "More Than 1 Year Experience";
  if (trimmed === "0–1 Year Experience" || trimmed === "0-1 Year Experience") return "0–1 Year Experience";
  if (trimmed === "More Than 1 Year Experience") return "More Than 1 Year Experience";
  return "Fresher";
}

export function sanitizeMockConfig(body: Record<string, unknown> = {}): MockConfig {
  const role = String(body.role || body.targetRole || "Software Engineer").trim().slice(0, 120);
  const rawExp = body.experienceCategory || body.difficulty || body.experienceLevel;
  const experienceCategory = normalizeExperienceCategory(rawExp);
  const tone = typeof body.tone === "string" ? body.tone : "Professional";
  const interviewType = typeof body.interviewType === "string" ? body.interviewType : "Role Interview";

  return {
    role: role || "Software Engineer",
    experienceCategory,
    interviewType,
    tone,
    interviewLength: MOCK_INTERVIEW_QUESTION_COUNT,
    difficulty: experienceCategory,
  };
}


function generateExperienceGroundedFallbacks(
  role: string,
  experienceCategory: ExperienceCategory,
  skills: string[],
): StructuredMockQuestion[] {
  const primarySkill = skills[0] || "core technologies";
  const secondarySkill = skills[1] || "system tools";

  if (experienceCategory === "Fresher") {
    return [
      {
        id: "q-1",
        question: `Could you introduce yourself, your academic background, and what inspired you to pursue a career as a ${role}?`,
        role,
        experienceCategory,
        category: "Introduction",
        tips: "Share a concise 60-90 second introduction highlighting academic learning, foundational strengths, and enthusiasm for the role.",
        expectedCriteria: "Clear communication, genuine motivation, structured self-summary.",
      },
      {
        id: "q-2",
        question: `What are the core technical fundamentals of ${primarySkill}, and how do they apply to building modern applications?`,
        role,
        experienceCategory,
        category: "Technical Fundamentals",
        tips: "Explain basic concepts, lifecycle, syntax, and how data flows through the application.",
        expectedCriteria: "Accurate conceptual understanding of core fundamentals without memorized buzzwords.",
      },
      {
        id: "q-3",
        question: `Can you explain the difference between synchronous and asynchronous operations, and where you would use each?`,
        role,
        experienceCategory,
        category: "Technical Fundamentals",
        tips: "Use clear analogies and explain how blocking vs non-blocking execution affects application responsiveness.",
        expectedCriteria: "Clarity on execution order, thread handling, and practical use cases.",
      },
      {
        id: "q-4",
        question: `Walk me through a project you completed during college or coursework. What was your individual role and technical implementation?`,
        role,
        experienceCategory,
        category: "Academic Projects",
        tips: "Use the STAR method: Situation, Task, Actions you personally took, and the Result.",
        expectedCriteria: "Individual ownership, explanation of technical stack, honest reflection on challenges.",
      },
      {
        id: "q-5",
        question: `When writing code in ${primarySkill}, how do you test your work and verify that your solution handles edge cases?`,
        role,
        experienceCategory,
        category: "Problem Solving",
        tips: "Mention testing boundary conditions, invalid inputs, and unit testing basics.",
        expectedCriteria: "Demonstrates attention to detail and proactive quality mindset.",
      },
      {
        id: "q-6",
        question: `Describe a difficult programming bug you encountered in a project. How did you diagnose and fix it?`,
        role,
        experienceCategory,
        category: "Debugging Fundamentals",
        tips: "Explain your debugging steps: reproducing the error, inspecting logs, isolating components, and validating the fix.",
        expectedCriteria: "Structured analytical debugging approach rather than random guessing.",
      },
      {
        id: "q-7",
        question: `How do you approach learning a new programming language, library, or tool like ${secondarySkill} quickly?`,
        role,
        experienceCategory,
        category: "Learning & Adaptability",
        tips: "Discuss reading official documentation, building small prototypes, and learning from peers.",
        expectedCriteria: "Self-motivation, growth mindset, and systematic learning habits.",
      },
      {
        id: "q-8",
        question: `Tell me about a time you worked on a team project and had a disagreement regarding technical direction. How did you resolve it?`,
        role,
        experienceCategory,
        category: "Behavioral & Collaboration",
        tips: "Focus on active listening, collaborative compromise, and team alignment.",
        expectedCriteria: "Maturity, respectful teamwork, and focus on project success.",
      },
      {
        id: "q-9",
        question: `How do you explain technical details or issues to classmates or project stakeholders who may not be technical?`,
        role,
        experienceCategory,
        category: "Communication",
        tips: "Highlight using analogies, avoiding unnecessary jargon, and focusing on user impact.",
        expectedCriteria: "Empathetic, clear communication tailored to the audience.",
      },
      {
        id: "q-10",
        question: `What areas of ${role} are you most excited to explore and master during your first 6 months on the job?`,
        role,
        experienceCategory,
        category: "Career Vision",
        tips: "Align your personal curiosity with practical skills valuable to engineering teams.",
        expectedCriteria: "Goal-oriented, practical enthusiasm, and commitment to learning.",
      },
    ];
  }

  if (experienceCategory === "0–1 Year Experience") {
    return [
      {
        id: "q-1",
        question: `Give an overview of your recent engineering experience as a ${role}, highlighting the tools and technologies you work with daily.`,
        role,
        experienceCategory,
        category: "Introduction & Context",
        tips: "Deliver a crisp overview of your responsibilities, team setting, and primary tech stack.",
        expectedCriteria: "Concise summary of hands-on responsibilities and day-to-day workflow.",
      },
      {
        id: "q-2",
        question: `In your practical work with ${primarySkill}, what design patterns or coding standards do you enforce to keep code clean and maintainable?`,
        role,
        experienceCategory,
        category: "Technical Implementation",
        tips: "Mention modular architecture, separation of concerns, linting, and meaningful naming conventions.",
        expectedCriteria: "Grounded understanding of maintainable engineering beyond beginner scripts.",
      },
      {
        id: "q-3",
        question: `How do you handle API integration, error boundaries, and state management when connecting services with ${secondarySkill}?`,
        role,
        experienceCategory,
        category: "Technical Implementation",
        tips: "Discuss status codes, defensive parsing, retries, and clean user error feedback.",
        expectedCriteria: "Robust handling of real-world network and service failure modes.",
      },
      {
        id: "q-4",
        question: `Describe a specific feature or module you implemented from ticket to deployment. What challenges did you solve along the way?`,
        role,
        experienceCategory,
        category: "Hands-on Projects",
        tips: "Walk through requirements clarification, implementation choices, code reviews, and testing.",
        expectedCriteria: "Clear explanation of individual contribution and end-to-end task ownership.",
      },
      {
        id: "q-5",
        question: `Walk me through how you troubleshoot an unexpected regression or performance slowdown in your application.`,
        role,
        experienceCategory,
        category: "Debugging & Diagnostics",
        tips: "Mention using browser dev tools, profiling, application logs, and git bisect.",
        expectedCriteria: "Methodical diagnostic process and understanding of telemetry.",
      },
      {
        id: "q-6",
        question: `How do you ensure test coverage for your work? What is your strategy for writing unit versus integration tests?`,
        role,
        experienceCategory,
        category: "Quality & Testing",
        tips: "Discuss mock dependencies, testing critical user paths, and CI test automation.",
        expectedCriteria: "Practical testing mindset balancing velocity and test coverage.",
      },
      {
        id: "q-7",
        question: `When given an ambiguous task or changing requirements from product managers, how do you clarify expectations and manage your time?`,
        role,
        experienceCategory,
        category: "Real-world Scenarios",
        tips: "Emphasize asking clarifying questions, breaking work into smaller milestones, and proactive updates.",
        expectedCriteria: "Professional communication, autonomy, and proactive stakeholder management.",
      },
      {
        id: "q-8",
        question: `Describe a time you received constructive feedback on a pull request or code review. How did you incorporate it?`,
        role,
        experienceCategory,
        category: "Collaboration & Growth",
        tips: "Focus on humility, welcoming senior guidance, and applying the learning across future code.",
        expectedCriteria: "Receptiveness to feedback and commitment to code craft.",
      },
      {
        id: "q-9",
        question: `How do you prioritize fixing technical debt versus shipping new sprint tickets when timelines are tight?`,
        role,
        experienceCategory,
        category: "Engineering Trade-offs",
        tips: "Explain logging debt tickets, refactoring as part of feature work, and transparently communicating risks.",
        expectedCriteria: "Pragmatism and understanding of business delivery pressures.",
      },
      {
        id: "q-10",
        question: `What technical milestone or domain capability are you targeting to level up in your career as a ${role} over the next year?`,
        role,
        experienceCategory,
        category: "Professional Growth",
        tips: "Mention specific architectures, tools, or ownership responsibilities you aim to take on.",
        expectedCriteria: "Clear forward trajectory and self-driven professional maturity.",
      },
    ];
  }

  // More Than 1 Year Experience
  return [
    {
      id: "q-1",
      question: `Please summarize your professional background as a ${role}, focusing on the scale, architecture, and impact of the systems you have built.`,
      role,
      experienceCategory,
      category: "Architecture & Experience",
      tips: "Highlight system architecture, scale (users/throughput), business value delivered, and technical leadership.",
      expectedCriteria: "High-level architectural perspective combined with measurable business impact.",
    },
    {
      id: "q-2",
      question: `When designing a core service using ${primarySkill}, how do you evaluate architectural trade-offs like consistency, latency, and scalability?`,
      role,
      experienceCategory,
      category: "System Design & Trade-offs",
      tips: "Discuss caching strategies, data partitioning, asynchronous pipelines, and CAP theorem trade-offs.",
      expectedCriteria: "Deep technical maturity, understanding of trade-offs rather than one-size-fits-all dogmas.",
    },
    {
      id: "q-3",
      question: `How do you structure database schemas, indexes, and queries in ${secondarySkill} to avoid bottlenecks as data volume scales?`,
      role,
      experienceCategory,
      category: "Data & Performance",
      tips: "Discuss query planning, indexing strategies, connection pooling, and caching invalidation.",
      expectedCriteria: "Strong technical grounding in database performance and optimization.",
    },
    {
      id: "q-4",
      question: `Describe a mission-critical system or complex feature you designed and led. What key trade-offs did you make during implementation?`,
      role,
      experienceCategory,
      category: "Complex Projects",
      tips: "Walk through the architectural blueprint, alternative solutions considered, and lessons learned post-launch.",
      expectedCriteria: "Proven ownership of architectural decisions and long-term consequences.",
    },
    {
      id: "q-5",
      question: `Walk me through a high-severity production outage or critical bug you triaged. How did you mitigate impact and prevent recurrence?`,
      role,
      experienceCategory,
      category: "Incident Management",
      tips: "Discuss immediate mitigation, root cause analysis (RCA), telemetry/monitoring, and post-mortem preventative actions.",
      expectedCriteria: "Calm, structured incident response, observability skills, and durable remediation.",
    },
    {
      id: "q-6",
      question: `How do you maintain observability, structured logging, and alerting for distributed systems in production?`,
      role,
      experienceCategory,
      category: "Reliability & Observability",
      tips: "Discuss metrics, distributed tracing, error budgets, and alerting thresholds to avoid alert fatigue.",
      expectedCriteria: "Production-ready engineering mindset prioritizing system reliability.",
    },
    {
      id: "q-7",
      question: `Tell me about a time you advocated for a major architectural change or tech stack migration against initial team hesitation.`,
      role,
      experienceCategory,
      category: "Technical Leadership",
      tips: "Focus on creating proof-of-concepts, benchmarking data, risk mitigation plans, and bringing the team along.",
      expectedCriteria: "Data-driven persuasion, technical leadership, and respect for organizational inertia.",
    },
    {
      id: "q-8",
      question: `How do you mentor junior engineers, conduct thorough architectural code reviews, and elevate overall team code quality?`,
      role,
      experienceCategory,
      category: "Mentorship & Standards",
      tips: "Discuss establishing shared architectural guidelines, empathetic code reviews, and pair programming.",
      expectedCriteria: "Force multiplier mentality and dedication to collective engineering excellence.",
    },
    {
      id: "q-9",
      question: `How do you balance rapid delivery for business stakeholders with managing technical debt and architectural resilience?`,
      role,
      experienceCategory,
      category: "Strategic Decision Making",
      tips: "Explain framing technical debt in terms of business velocity, risk, and establishing dedicated refactoring bandwidth.",
      expectedCriteria: "Executive maturity and strong alignment between engineering decisions and business goals.",
    },
    {
      id: "q-10",
      question: `Where do you see the architectural and technical landscape of ${role} heading, and how are you preparing your systems for it?`,
      role,
      experienceCategory,
      category: "Industry Vision",
      tips: "Discuss evolving paradigms (e.g., AI augmentation, serverless, micro-frontends, edge computing) and practical adoption.",
      expectedCriteria: "Forward-thinking vision combined with pragmatic real-world engineering judgment.",
    },
  ];
}

export async function buildMockQuestions(config: MockConfig): Promise<StructuredMockQuestion[]> {
  const { role, experienceCategory } = config;

  // 1. Retrieve role catalog data for skills grounding
  let roleSkills: string[] = [];
  try {
    const roleRecord = await prisma.roleCatalog.findFirst({
      where: { title: { equals: role, mode: "insensitive" }, status: "active" },
    });
    if (roleRecord) {
      const essential = Array.isArray(roleRecord.essentialSkills) ? (roleRecord.essentialSkills as string[]) : [];
      const core = Array.isArray(roleRecord.coreTopics) ? (roleRecord.coreTopics as string[]) : [];
      const tools = Array.isArray(roleRecord.tools) ? (roleRecord.tools as string[]) : [];
      roleSkills = [...essential, ...core, ...tools].filter((s) => typeof s === "string" && s.trim().length > 0);
    }
  } catch {
    // Best effort
  }

  // 2. Retrieve approved backend interview questions from question bank
  let bankQuestions: { question: string; category: string; difficulty: string; tips: string | null }[] = [];
  try {
    const rows = await prisma.interviewQuestion.findMany({
      where: {
        status: "active",
        OR: [
          { role: { contains: role, mode: "insensitive" } },
          { role: "All Roles" },
        ],
      },
      take: 15,
      orderBy: { createdAt: "desc" },
    });
    bankQuestions = rows.map((r) => ({
      question: r.question,
      category: r.category || "Technical",
      difficulty: r.difficulty || "Medium",
      tips: r.tips,
    }));
  } catch {
    // Best effort
  }

  const groundingSkills = roleSkills.slice(0, 8);
  const groundingQuestions = bankQuestions.slice(0, 6).map((q) => `• [${q.category}] ${q.question}`);

  const prompt =
    `You are an experienced, warm hiring manager conducting a realistic, structured mock interview for a candidate.\n` +
    `Role: "${role}"\n` +
    `Experience Category: "${experienceCategory}"\n` +
    `Tone: "${config.tone}"\n\n` +
    `CONVERSATIONAL HUMAN TONE RULES:\n` +
    `- Frame questions naturally as spoken English by a friendly, human interviewer in a real-time call.\n` +
    `- Use short, clear sentences. Avoid robotic lists, bullet points, asterisks, hash marks, or backticks in question text.\n\n` +
    `GROUNDING CONTEXT FROM BACKEND QUESTION BANK & ROLE CATALOG:\n` +
    `Key Skills/Topics: ${groundingSkills.length ? groundingSkills.join(", ") : "Standard industry competencies"}\n` +
    `Approved Reference Questions:\n${groundingQuestions.length ? groundingQuestions.join("\n") : "None specified"}\n\n` +
    `EXPERIENCE-AWARE QUESTION DEPTH RULES (STRICT):\n` +
    (experienceCategory === "Fresher"
      ? `- Questions MUST focus on fundamental concepts, academic projects, practical learning, entry-level problem solving, and communication.\n` +
        `- Do NOT expect extensive production architecture or enterprise incident experience.\n`
      : experienceCategory === "0–1 Year Experience"
      ? `- Questions MUST focus on role-specific practical implementation, junior engineering tasks, tooling, debugging, and real-world sprint contributions.\n`
      : `- Questions MUST probe architecture, complex trade-offs, debugging distributed issues, technical leadership, and ownership.\n`) +
    `\n` +
    `Generate EXACTLY 10 distinct, structured interview questions in JSON with this exact shape:\n` +
    `{\n` +
    `  "questions": [\n` +
    `    {\n` +
    `      "id": "q-1",\n` +
    `      "question": "Clear, professional question text tailored to ${role} and ${experienceCategory}",\n` +
    `      "category": "Introduction|Technical Fundamentals|Hands-on Implementation|Architecture & Trade-offs|Debugging|Behavioral|Communication",\n` +
    `      "tips": "Practical tip for answering using STAR or structured thinking",\n` +
    `      "expectedCriteria": "Specific key criteria expected in a high-scoring answer",\n` +
    `      "followUpHint": "Optional probing follow-up topic"\n` +
    `    }\n` +
    `  ]\n` +
    `}\n\n` +
    `Return ONLY valid JSON.`;

  try {
    const parsed = await generateJson<{ questions?: StructuredMockQuestion[] }>([{ text: prompt }]);
    if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 8) {
        const valid = parsed.questions
          .filter((q) => q && typeof q.question === "string" && q.question.trim().length > 10)
          .map((q, idx) => ({
            id: `q-${idx + 1}`,
            question: q.question.trim(),
            role,
            experienceCategory,
            category: q.category || "Technical",
            tips: q.tips || "Structure your answer with clear examples and measurable outcomes.",
            expectedCriteria: q.expectedCriteria || "Direct relevance, technical accuracy, and structured delivery.",
            followUpHint: q.followUpHint || undefined,
            kind: "Mock",
          }));

        // Deduplicate
        const seen = new Set<string>();
        const unique: StructuredMockQuestion[] = [];
        for (const item of valid) {
          const norm = item.question.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (!seen.has(norm)) {
            seen.add(norm);
            unique.push(item);
          }
        }

        if (unique.length >= MOCK_INTERVIEW_QUESTION_COUNT) {
          return unique.slice(0, MOCK_INTERVIEW_QUESTION_COUNT);
        }

        // Fill remaining with deterministic grounded fallbacks
        const fallbacks = generateExperienceGroundedFallbacks(role, experienceCategory, groundingSkills);
        for (const fb of fallbacks) {
          if (unique.length >= MOCK_INTERVIEW_QUESTION_COUNT) break;
          const norm = fb.question.toLowerCase().replace(/[^a-z0-9]/g, "");
          if (!seen.has(norm)) {
            seen.add(norm);
            unique.push(fb);
          }
        }
        return unique.slice(0, MOCK_INTERVIEW_QUESTION_COUNT);
      }
    } catch {
    // Fall back to deterministic grounded questions
  }

  return generateExperienceGroundedFallbacks(role, experienceCategory, groundingSkills);
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const config = sanitizeMockConfig(body);
    const questions = await buildMockQuestions(config);
    const row = await prisma.mockInterview.create({
      data: {
        userId: session.id,
        interviewType: config.interviewType,
        role: config.role,
        difficulty: config.experienceCategory, // Store experience category in difficulty field
        tone: config.tone,
        interviewLength: MOCK_INTERVIEW_QUESTION_COUNT,
        questions: questions as unknown as object,
        answers: [],
        status: "in_progress",
      },
    });
    return created({
      sessionId: row.id,
      config,
      questions,
    });
  } catch (e) {
    return prismaError(e);
  }
}
