import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { generateContent } from "@/lib/ai";
import { WHITELIST_MODELS } from "@/lib/puter-ai-router";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export interface GenerateContentRequest {
  contentType: string;
  prompt: string;
  model?: string;
  tone?: string;
  targetRole?: string;
  companyName?: string;
  length?: string;
}

const PRESET_INSTRUCTIONS: Record<string, string> = {
  resume_bullets:
    "You are a principal technical resume writer. Generate 4-6 high-impact, ATS-optimized bullet points using the Google X-Y-Z formula ('Accomplished [X] as measured by [Y], by doing [Z]'). Start each bullet with a powerful action verb, quantify metrics, and emphasize modern technologies.",
  cover_letter:
    "You are an executive career advisor. Write a compelling, tailored technical cover letter. Emphasize alignment with the company's mission, concrete technical accomplishments, and cultural contribution. Avoid generic templates and corporate clichés.",
  skill_summary:
    "You are an elite career brander. Craft a high-impact technical skill summary and professional bio highlighting core competencies, technical leadership, and strategic business impact.",
  interview_answers:
    "You are a seasoned technical interview coach. Structure the answer using the STAR method (Situation, Task, Action, Result) with specific technical depth, measurable results, and professional reflection.",
  cold_email:
    "You are a career networking and outreach expert. Write an engaging, concise cold email to a hiring manager or recruiter. Hook interest immediately, articulate unique value, and propose a low-friction 15-minute conversation.",
  linkedin_post:
    "You are a top tech thought leader. Write an engaging, high-reach LinkedIn post with an irresistible hook, clear bulleted takeaways, whitespace for mobile readability, and a thought-provoking call to action.",
};

const TONE_INSTRUCTIONS: Record<string, string> = {
  professional: "Tone: Polished, professional, and authoritative.",
  executive: "Tone: High-level executive, strategic, focused on business impact, architecture, and leadership.",
  bold: "Tone: Direct, confident, punchy, and result-driven.",
  friendly: "Tone: Warm, collaborative, empathetic, and authentic yet technically credible.",
};

const MODEL_MAP: Record<string, string> = {
  gemini: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE,
  claude: WHITELIST_MODELS.CLAUDE_SONNET_5,
  gpt: WHITELIST_MODELS.GPT_5_4_NANO,
};

function generateFallbackContent(req: GenerateContentRequest): string {
  const role = req.targetRole || "Senior Software Engineer";
  const company = req.companyName || "TechCorp";

  switch (req.contentType) {
    case "resume_bullets":
      return `• Architected and deployed microservices infrastructure using TypeScript, Node.js, and Kubernetes, reducing system latency by 42% for 250K+ daily active users.
• Spearheaded frontend performance optimization, eliminating 350KB of unused bundle dependencies and improving Google Core Web Vitals score from 68 to 96.
• Engineered distributed event-driven data pipeline handling 10M+ events per day with 99.99% availability on AWS.
• Championed comprehensive automated testing across core services, increasing code coverage from 64% to 91% and cutting production bug escapes by 35%.
• Mentored 6 software engineers on system design principles, resulting in accelerated feature delivery cycles and team velocity growth.`;

    case "cover_letter":
      return `Dear Hiring Team at ${company},

I am writing to express my strong enthusiasm for the ${role} position. With a strong track record of engineering scalable systems and leading high-impact product initiatives, I am eager to contribute to ${company}'s technical vision.

Throughout my career, I have focused on building performant, reliable architectures that solve complex user problems. At my previous organization, I led the transition to a modern modular architecture, which improved system reliability to 99.98% while reducing operational cloud expenditure by 28%. I prioritize writing clean, maintainable code, establishing robust observability, and fostering cross-functional alignment.

What excites me most about ${company} is your commitment to technical excellence and user-centric innovation. I would welcome the opportunity to discuss how my technical expertise and problem-solving mindset can accelerate your engineering roadmap.

Thank you for your time and consideration.

Warm regards,
Alex Morgan`;

    case "skill_summary":
      return `Executive Summary:
Innovative ${role} with 6+ years of hands-on expertise building enterprise-grade cloud architectures, intuitive web applications, and resilient microservices. Proven success leading technical teams, improving engineering velocity, and aligning technical strategy with measurable business revenue.

Core Competencies:
• Architecture & Systems: Microservices, Distributed Systems, Event-Driven Architecture, RESTful & GraphQL APIs
• Languages & Frameworks: TypeScript, React, Next.js, Node.js, Python, PostgreSQL, Redis
• Cloud & DevOps: AWS, Docker, Kubernetes, CI/CD Pipelines, Infrastructure as Code, Monitoring (Datadog/Prometheus)
• Leadership & Collaboration: Agile Mentorship, System Design Reviews, Technical Roadmapping, Cross-Functional Execution`;

    case "interview_answers":
      return `Question: Tell me about a time you handled a critical production incident under pressure.

Situation:
During our peak product launch, our primary checkout API experienced an unexpected 5x surge in traffic, causing response latency to spike from 120ms to over 4 seconds, leading to connection timeouts.

Task:
As the tech lead on call, my responsibility was to immediately triage the root cause, mitigate the immediate customer-facing outage, and establish a permanent architectural fix without data loss.

Action:
1. Identification: I examined our APM dashboards and identified severe database connection pool exhaustion caused by an unindexed query in our inventory validation service.
2. Immediate Mitigation: I enacted a quick hotfix to enable Redis read-through caching for high-frequency inventory lookups, dropping database load by 75% within 8 minutes.
3. Long-term Resolution: We added the required compound database index, implemented circuit breakers with graceful fallback responses, and established automated load testing gates in CI.

Result:
System latency returned to sub-100ms within 15 minutes of triage. The new caching layer and circuit breakers successfully handled the remainder of the launch traffic with zero downtime, and the incident post-mortem led to improved team monitoring playbooks.`;

    case "cold_email":
      return `Subject: Quick note regarding ${role} at ${company}

Hi [Hiring Manager],

I came across ${company}'s recent technical milestone on expanding developer tooling, and I was genuinely impressed by your team's approach to developer productivity.

Over the past 5 years as a ${role}, I've specialized in architecting scalable platforms and high-velocity web products-most recently reducing API latency by 45% and building tools used by thousands of developers daily.

I know your time is valuable. Would you be open to a brief 10-minute introductory conversation next Tuesday or Thursday to explore if my technical background aligns with your engineering goals?

Best regards,
Alex Morgan
GitHub / Projects: https://github.com`;

    case "linkedin_post":
    default:
      return `💡 The biggest architectural mistake I made early in my career wasn't picking the wrong database or framework.

It was optimizing for theoretical scale before validating actual user demand.

Here are 3 rules I follow now as a ${role} to ship high-impact software:

1. Simplicity over premature complexity. A clean monolith with clear boundaries will beat an unmanageable microservice sprawl every time.
2. Measure before refactoring. Never guess what's slow-use telemetry, profile memory allocations, and find the actual bottleneck.
3. Prioritize developer experience. Great automated tests and fast CI pipelines compound team velocity more than any single feature.

What's the #1 engineering lesson that completely changed how you build systems?

#SoftwareEngineering #TechLeadership #WebDevelopment #Coding`;
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSessionUser(req);
    if (!session) return unauthorized();

    const rl = rateLimit.ai(req, session.id);
    if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

    const body: GenerateContentRequest = await req.json().catch(() => ({}));
    const { contentType, prompt, model, tone, targetRole, companyName, length } = body;

    if (!contentType) {
      return fail("Content type is required", 400);
    }

    const presetInstruction = PRESET_INSTRUCTIONS[contentType] || PRESET_INSTRUCTIONS.resume_bullets;
    const toneInstruction = TONE_INSTRUCTIONS[tone || "professional"] || TONE_INSTRUCTIONS.professional;
    const lengthGuide = length === "concise" ? "~150 words" : length === "comprehensive" ? "~500 words" : "~300 words";

    const systemPrompt = `${presetInstruction}
${toneInstruction}
Target Length: ${lengthGuide}.
Target Role: ${targetRole || "Professional / Engineer"}
Target Organization/Audience: ${companyName || "General Professional Audience"}

Strict Instructions:
- Deliver only the finished, high-impact content.
- Do not include meta-chatter, disclaimers, or intro/outro conversational filler (e.g. do not say "Here is your cover letter:").
- Format with markdown headers, bold text, and clean bullet points where appropriate for maximum visual hierarchy and readability.`;

    const userPrompt = prompt?.trim()
      ? `User Context & Requirements:\n${prompt}`
      : `Generate a top-tier example tailored for a ${targetRole || "Senior Engineer"} targeting ${companyName || "a leading tech company"}.`;

    const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;
    const modelCandidate = MODEL_MAP[model || "gemini"] || WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE;

    let output = "";

    try {
      const generated = await generateContent([{ text: fullPrompt }], {
        model: modelCandidate,
        temperature: 0.7,
      });
      if (generated && generated.trim().length > 20) {
        output = generated.trim();
      }
    } catch (err) {
      console.warn("[ContentStudio] AI generation failed, using intelligent fallback:", err);
    }

    if (!output) {
      output = generateFallbackContent(body);
    }

    // Persist to ContentHistory table scoped to authenticated user
    const historyItem = await prisma.contentHistory.create({
      data: {
        userId: session.id,
        type: contentType,
        input: {
          prompt: prompt || "",
          model: model || "gemini",
          tone: tone || "professional",
          targetRole: targetRole || "",
          companyName: companyName || "",
          length: length || "standard",
        },
        output,
      },
    });

    // Record activity for daily goals / checklist
    await prisma.userActivity
      .create({
        data: {
          userId: session.id,
          type: contentType === "linkedin_post" ? "linkedin_post" : "content_generation",
          detail: JSON.stringify({
            historyId: historyItem.id,
            contentType,
            model: model || "gemini",
          }),
        },
      })
      .catch(() => {});

    return ok(historyItem);
  } catch (error) {
    console.error("[ContentStudio] Generate handler error:", error);
    return fail("Failed to generate content. Please try again.", 500);
  }
}
