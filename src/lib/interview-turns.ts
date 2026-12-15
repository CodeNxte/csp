import "server-only";

import { generateContent } from "@/lib/ai";
import { WHITELIST_MODELS } from "@/lib/puter-ai-router";
import { sanitizePII } from "@/lib/privacySanitizer";
import type { AnswerEvaluation } from "@/lib/interview-evaluation";
import type { InterviewTurnTurn } from "@/types/interview";

/**
 * Dynamic interview turn generation for the hands-free voice room.
 *
 * The room no longer pre-generates a fixed question array: after every spoken
 * answer it posts the live conversation to the backend and the model reacts to
 * that actual answer, then asks exactly one follow-up or moves the topic on.
 * When the AI is unavailable the deterministic fallback keeps the session
 * running so an AI outage never breaks the call.
 *
 * ADAPTIVE BEHAVIOUR (Task C): the route attaches a fresh `AnswerEvaluation`
 * for the just-completed answer to the context; the prompt then instructs the
 * interviewer to (a) drill deeper when the answer is strong, (b) step down to
 * a simpler check when the candidate struggles, (c) pursue the specific
 * missing concepts, (d) politely redirect an off-topic answer, and (e) never
 * repeat an already-asked question. Difficulty recorded per question drives
 * progression; `followUpOf` marks follow-up relationships for the report.
 */

export interface InterviewTurnContext {
  mode: "mock" | "resume";
  targetRole: string;
  interviewType?: string | null;
  experienceLevel?: string | null;
  tone?: string | null;
  /** Candidate's display name for the mandatory opening greeting. */
  candidateName?: string | null;
  /** Sanitized resume payload (mock sessions pass role-bank data instead). */
  resumeData?: unknown;
  /** Structured client profile (skills / projects / metric claims). */
  resumeProfile?: {
    skills?: string[];
    projects?: Array<{ name?: string; stack?: string[]; bulletClaims?: string[] }>;
    claimsWithMetrics?: string[];
  } | null;
  history: InterviewTurnTurn[];
  latestUserAnswer?: string | null;
  /** Candidate answers already stored for this session. */
  answeredCount: number;
  /** Session cap (candidate answers), clamped by the route. */
  maxTurns: number;
  /** Evaluation of the just-completed answer (drives adaptive behaviour). */
  lastEvaluation?: AnswerEvaluation | null;
  /** Difficulty of the question that produced `lastEvaluation`. */
  lastQuestionDifficulty?: string | null;
  /** Difficulty the NEXT question should target (optionally escalated). */
  nextDifficulty?: string;
}

export interface InterviewTurnResult {
  text: string;
  question: string | null;
  done: boolean;
  source: "ai" | "fallback";
}

const INTERVIEWER_NAME = "Sphere";
const MAX_PROMPT_TAIL = 8;
const MAX_ANSWER_CHARS = 1400;
const MAX_TURNS_CHARS = 900;

/** Collapse model output into clean spoken English (no markdown/fences). */
function sanitizeSpokenText(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^\)]+\)/g, "$1")
    .replace(/[#*_~>]/g, "")
    .replace(/^(\s*[-+*•]|\d+[.)])\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["'"']+|["'"']+$/g, "");
}

/** Cut at a sentence boundary near the cap so TTS never reads a half thought. */
function clampSentences(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars);
  const cut = Math.max(slice.lastIndexOf(". "), slice.lastIndexOf("? "), slice.lastIndexOf("! "));
  return cut > 40 ? slice.slice(0, cut + 1).trim() : `${slice.trim()}...`;
}

function listOr(items: unknown): string[] {
  return Array.isArray(items) ? items.filter((i): i is string => typeof i === "string" && i.trim().length > 0).slice(0, 8) : [];
}

/** Flatten the resume/session payload down to the permitted interview context.
 * PII is re-sanitized defensively here: whatever reaches Sphere's prompt must
 * never contain contact details, even if an upstream caller forgot to strip. */
function describeResume(ctx: InterviewTurnContext): string {
  const data = (ctx.resumeData && typeof ctx.resumeData === "object" ? ctx.resumeData : {}) as Record<string, unknown>;
  const profile = ctx.resumeProfile ?? null;
  const skills = [...listOr(data.skills), ...listOr(data.technologies), ...(profile?.skills ?? [])];
  const projects = listOr(data.projects).slice(0, 4);
  if (!projects.length && Array.isArray(profile?.projects)) {
    projects.push(...profile.projects.map((p) => (typeof p?.name === "string" ? p.name : "")).filter(Boolean));
  }
  const experience = listOr(data.experience).slice(0, 4);
  const claims = [...listOr(data.claims), ...(profile?.claimsWithMetrics ?? [])].slice(0, 4);
  const education = listOr(data.education).slice(0, 4);
  const parts: string[] = [];
  if (skills.length) parts.push(`Skills: ${skills.join(", ")}`);
  if (experience.length) parts.push(`Work Experience: ${experience.join(" | ")}`);
  if (projects.length) parts.push(`Projects: ${projects.join(" | ")}`);
  if (claims.length) parts.push(`Achievements & quantified claims: ${claims.join(" | ")}`);
  if (education.length) parts.push(`Education: ${education.join(" | ")}`);
  const years = typeof data.experienceYears === "number" ? `${data.experienceYears} yrs` : "";
  if (years) parts.push(`Total experience: ${years}`);
  // Defense-in-depth PII scrub on everything the model will see.
  return sanitizePII(parts.join("\n"), { redactIds: true }).slice(0, MAX_TURNS_CHARS);
}

function transcriptTail(ctx: InterviewTurnContext): string {
  const lines: string[] = [];
  for (const t of ctx.history.slice(-MAX_PROMPT_TAIL)) {
    lines.push(t.role === "interviewer" ? `Interviewer: ${t.text}` : `Candidate: ${t.text}`);
  }
  if (ctx.latestUserAnswer && ctx.latestUserAnswer.trim().length > 0) {
    lines.push(`Candidate (just now): ${ctx.latestUserAnswer.trim().slice(0, MAX_ANSWER_CHARS)}`);
  }
  return lines.join("\n");
}

/** Render the adaptive interviewer instructions for the just-graded answer. */
function adaptiveDirective(ctx: InterviewTurnContext): string[] {
  const ev = ctx.lastEvaluation;
  if (!ev) return [];
  const lines: string[] = [
    `- Candidate's answer was just evaluated: technical ${ev.technical.score}/100 (${ev.technical.depth} depth), communication ${ev.communication.score}/100, relevance ${ev.relevance.score}/100.`,
  ];
  if (ev.relevance.offTopic) {
    lines.push(
      "- The answer went OFF TOPIC: politely acknowledge the candidate, then gently REDIRECT back to the original question with a concrete reframing of what you are looking for. Do not move to a new topic yet.",
    );
  } else if (ev.technical.score >= 75) {
    lines.push(
      "- Strong answer: acknowledge it briefly, then either raise the difficulty (probe an edge case, trade-off, or system-level implication) or advance to the next resume-relevant topic. Do NOT reiterate their answer.",
    );
  } else if (ev.technical.score < 45) {
    lines.push(
      "- The candidate struggled: stay encouraging, ask ONE simpler, foundational question to verify baseline understanding (or clarify the vague part). Do NOT jump ahead in difficulty.",
    );
  }
  const missing = ev.technical.missing.slice(0, 2);
  if (missing.length && ev.technical.depth !== "shallow") {
    lines.push(
      `- Key concept(s) the answer did not cover: ${missing.map((m) => `"${m}"`).join(", ")}. Ask ONE focused follow-up on the most relevant of these.`,
    );
  }
  if (ev.technical.inaccurate.length) {
    lines.push(
      `- A technical inaccuracy was noted (${ev.technical.inaccurate
        .slice(0, 1)
        .map((i) => `"${i}"`)
        .join("")}). Probe it with a neutral clarifying question - do NOT lecture or correct the candidate outright.`,
    );
  }
  return lines;
}

/** Privacy rule shared by every interviewer prompt. */
const PRIVACY_RULE =
  "- PRIVACY: Never ask the candidate for their phone number, email address, or personal contact details. If the candidate offers them, politely skip past and continue with the interview.";

/** Render the interviewer prompt for one turn. */
export function buildTurnPrompt(ctx: InterviewTurnContext, closing: boolean): string {
  const contextBits = [
    `Target role: ${ctx.targetRole || "Software Engineer"}`,
    ctx.mode === "resume"
      ? "Interview kind: resume-grounded (probe the candidate's Projects, Work Experience, Technical Skills, Achievements and Education below)"
      : `Interview kind: role-generic (${ctx.interviewType || "Mixed"}) for this role`,
    ctx.experienceLevel ? `Candidate level: ${ctx.experienceLevel}` : "",
    ctx.tone && ctx.tone !== "Professional" ? `Tone requested: ${ctx.tone}` : "",
    describeResume(ctx),
  ].filter(Boolean);

  if (closing) {
    return [
      `You are ${INTERVIEWER_NAME}, a warm, upbeat senior engineer conducting a live face-to-face voice interview on a video call.`,
      "",
      `This is the FINAL turn - the interview is over. Speak the closing message: warmly thank the candidate by conversation, tell them this wraps the session, and say their scored report is being prepared. Do NOT ask any question. Exactly 2 short sentences, plain spoken English, no markdown, no emojis, no labels.`,
      "",
      "Conversation so far:",
      transcriptTail(ctx),
      "",
      contextBits.join("\n").length > 600 ? contextBits.join("\n").slice(0, 600) : contextBits.join("\n"),
      "",
      "Return ONLY the closing sentences.",
    ].join("\n");
  }

  const opening = ctx.answeredCount === 0;
  const candidateName = (ctx.candidateName || "").trim().split(/\s+/)[0];
  const difficultyLine = ctx.nextDifficulty
    ? `Target difficulty for THIS question: ${ctx.nextDifficulty}.`
    : "";

  // Question-source contract: Mode A pulls from the spoken answer + role +
  // core fundamentals + behavioral; Mode B probes the five resume sections and
  // blends them with the candidate's prior spoken answers.
  const questionSource = ctx.mode === "resume"
    ? [
        "- Question sources for this resume-based interview, in rotating priority:",
        "  1. Probe the candidate's listed PROJECTS: architecture choices, tools used, individual ownership, trade-offs and results.",
        "  2. Probe their WORK EXPERIENCE: role responsibilities, real delivery stories, teamwork and ownership under pressure.",
        "  3. Probe their TECHNICAL SKILLS: how deeply they actually know the tools their resume claims.",
        "  4. Probe their ACHIEVEMENTS & quantified claims: verify the numbers, ask how they were measured.",
        "  5. Probe their EDUCATION: how their academic background connects to this role.",
        "  Always blend these probes with what the candidate just said in their previous spoken answers.",
      ]
    : [
        "- Question sources for this standard role-based interview, in rotating priority:",
        "  1. A contextual follow-up on what the candidate just answered in their own words.",
        "  2. Core technical fundamentals expected for the target role (concepts, problem-solving, debugging).",
        "  3. Behavioral and situational questions (teamwork, failure, ownership, priorities).",
      ];

  return [
    `You are ${INTERVIEWER_NAME}, a warm, upbeat senior engineer conducting a live face-to-face voice interview on a video call. The candidate speaks; you answer out loud.`,
    "",
    "Rules:",
    "- Exactly 2–3 short spoken sentences (max 55 words). Sound human: contractions, natural energy, no filler.",
    opening
      ? `- This is the OPENING turn and question #1 of the interview is MANDATORY: greet the candidate by name (${candidateName ? `their first name is "${candidateName}"` : "use a friendly generic greeting if no name is known"}) and then ask the Self-Introduction question, e.g. "Welcome! To get started, please introduce yourself and walk me through your background." Ask exactly this ONE question and nothing else.`
      : "- First sentence: react specifically to what the candidate just said (reference its substance). Then ask exactly ONE next question - either drill deeper on that answer or move to the next relevant topic.",
    "- Ask ONE question only; wait for the complete answer; never bundle multiple questions.",
    "- Never repeat a question already asked in the transcript.",
    ...(ctx.mode === "resume"
      ? ["- Use the resume/project details when relevant; ground the question in the candidate's actual experience."]
      : ["- Ground the question in the target role's real expectations and the candidate's last answer."]),
    "- Give short natural acknowledgements (one sentence max); the model never shows scores to the candidate.",
    ...(difficultyLine ? [difficultyLine] : []),
    ...adaptiveDirective(ctx),
    `- Interview progress: ${ctx.answeredCount + 1} of ${ctx.maxTurns} total exchanges; this should be a question worth asking at this stage.`,
    "- Plain conversational English only: no markdown, no bullets, no numbering, no emojis, no labels, no stage directions.",
    "- STRICT ENGLISH-ONLY: Interpret candidate speech strictly as English regardless of regional or Indian accent. Generate all responses and interview questions exclusively in English using Latin script only. Never switch to or output Tamil, Hindi, or any other regional script.",
    PRIVACY_RULE,
    "",
    ...questionSource,
    "",
    "Resume & session context:",
    contextBits.join("\n") || "(no resume details)",
    "",
    "Conversation so far:",
    transcriptTail(ctx) || "(empty - this is the opening)",
    "",
    "Return ONLY the spoken text for this turn.",
  ].join("\n");
}

/** Warm role-aware fallback pool; index rotates so turns never repeat. */
function fallbackPool(ctx: InterviewTurnContext): string[] {
  const role = ctx.targetRole || "Software Engineer";
  const resumeMode = ctx.mode === "resume";
  const candidateName = (ctx.candidateName || "").trim().split(/\s+/)[0];
  const greeting = candidateName ? `Hello ${candidateName}, great to meet you` : `Hey, I'm ${INTERVIEWER_NAME}, great to meet you`;
  const pool: string[] = [
    `${greeting}. I'm ${INTERVIEWER_NAME}, and I'll be your interviewer today for the ${role} role. To get started, please introduce yourself and walk me through your background.`,
    `That's a solid start, thanks for sharing. Could you tell me about the most technically challenging project you've worked on and what made it hard?`,
    `Interesting, I like how you approached that. When things went wrong on that project, how did you and the team debug and recover?`,
    `Good detail there. Tell me about a time you disagreed with a teammate or reviewer - how did you resolve it?`,
    `Nicely explained. If you had to redesign your current or last project from scratch today, what would you improve first and why?`,
    `That makes sense. How do you usually decide between shipping something quickly and doing it the robust, scalable way?`,
    `Great, thanks. Walk me through how you'd diagnose a performance issue in a system you've built - how do you even start?`,
    `I appreciate the honesty there. What's a piece of technical work you're genuinely proud of, and what impact did it have?`,
    `Good one. How do you keep your skills current, and what have you learned recently that changed how you build?`,
    `Almost there. If you joined our team tomorrow, what would your first thirty days look like?`,
    `Thanks for that. Tell me about a time you received tough feedback on your work - what did you change?`,
    `Last stretch, you're doing great. What kind of problems do you want to work on over the next couple of years, and why?`,
  ];
  if (resumeMode && ctx.resumeProfile?.skills?.length) {
    const skill = ctx.resumeProfile.skills[1] ?? ctx.resumeProfile.skills[0];
    pool[2] = `Interesting, I like how you approached that. You've listed ${skill} - could you walk me through one concrete thing you built with it and the result?`;
  }
  if (resumeMode && ctx.resumeProfile?.projects?.length) {
    const project = ctx.resumeProfile.projects[0]?.name;
    if (project) {
      pool[1] = `Thanks for the introduction. Let's start with your project "${project}" - what was your individual ownership, and how did you make the key architecture decisions?`;
    }
  }
  return pool;
}

function fallbackTurn(ctx: InterviewTurnContext, closing: boolean): InterviewTurnResult {
  if (closing) {
    return {
      text: `That wraps our session - thank you so much for the thoughtful conversation. Your scored report is being prepared, and I hope this felt like a genuinely useful rehearsal.`,
      question: null,
      done: true,
      source: "fallback",
    };
  }
  const pool = fallbackPool(ctx);
  let pick = ctx.answeredCount % pool.length;
  if (ctx.answeredCount > 0 && pick === 0) pick = 1; // never hand back the greeting mid-session
  return { text: pool[pick], question: pool[pick], done: false, source: "fallback" };
}

/** Read back the stored question / answer JSON arrays as records. */
export function readTurnRecords(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
}

/**
 * Rebuild the live conversation transcript from persisted turns so the model
 * always sees the real interview (client copies are only advisory).
 */
export function buildTurnHistory(
  questions: unknown,
  answers: unknown,
  latestUserAnswer?: string | null,
): InterviewTurnTurn[] {
  const qs = readTurnRecords(questions);
  const as = readTurnRecords(answers);
  const history: InterviewTurnTurn[] = [];
  qs.forEach((q, i) => {
    const question = String(q.question ?? "").trim();
    if (!question) return;
    history.push({ role: "interviewer", text: question });
    const answered = as.find((a) => Number(a.index) === i);
    if (answered) {
      const text = String(answered.answer ?? "").trim();
      if (text) history.push({ role: "candidate", text: text.slice(0, MAX_ANSWER_CHARS) });
    }
  });
  if (latestUserAnswer && latestUserAnswer.trim().length > 0) {
    history.push({ role: "candidate", text: latestUserAnswer.trim().slice(0, MAX_ANSWER_CHARS) });
  }
  return history;
}

export const DIFFICULTY_ORDER = ["Easy", "Medium", "Hard"] as const;

export type Difficulty = (typeof DIFFICULTY_ORDER)[number];

/** Step the difficulty up or down (bounded); passes unknown values through. */
export function stepDifficulty(current: string | null | undefined, delta: 1 | 0 | -1): Difficulty {
  const idx = DIFFICULTY_ORDER.indexOf((current ?? "Medium") as Difficulty);
  const base = idx >= 0 ? idx : 1; // unknown values are treated as Medium
  return DIFFICULTY_ORDER[Math.max(0, Math.min(DIFFICULTY_ORDER.length - 1, base + delta))];
}

/** Upsert one answer slot (a voice retry of the same index overwrites it). */
export function upsertTurnAnswer(
  answers: Record<string, unknown>[],
  index: number,
  question: string,
  answer: string,
  skipped = false,
): Record<string, unknown>[] {
  return upsertTurnAnswerWithEvaluation(answers, index, question, answer, skipped, undefined);
}

/**
 * Upsert one answer slot together with its per-answer evaluation. A retry of
 * the same index overwrites the previous record and evaluation (the newest
 * spoken attempt is authoritative; the old evaluation is dropped with it).
 */
export function upsertTurnAnswerWithEvaluation(
  answers: Record<string, unknown>[],
  index: number,
  question: string,
  answer: string,
  skipped = false,
  evaluation?: AnswerEvaluation | null,
): Record<string, unknown>[] {
  const next = answers.filter((a) => Number(a.index) !== index);
  next.push({
    index,
    question,
    answer,
    answeredAt: new Date().toISOString(),
    ...(skipped ? { skipped: true } : {}),
    ...(evaluation ? { evaluation } : {}),
  });
  return next.sort((a, b) => Number(a.index) - Number(b.index));
}

/**
 * Generate the interviewer's next spoken turn.
 * AI-first, deterministic fallback second; never throws for a missing model.
 */
export async function generateInterviewTurn(
  ctx: InterviewTurnContext,
): Promise<InterviewTurnResult> {
  const closing = ctx.answeredCount >= Math.max(1, ctx.maxTurns);
  const prompt = buildTurnPrompt(ctx, closing);
  try {
    const raw = await generateContent([{ text: prompt }], {
      temperature: 0.8,
      model: WHITELIST_MODELS.GEMINI_3_8_FLASH,
    });
    const text = clampSentences(sanitizeSpokenText(raw), 600);
    if (closing) {
      if (text && text.length > 40 && !text.includes("?")) {
        return { text, question: null, done: true, source: "ai" };
      }
      return fallbackTurn(ctx, true);
    }
    if (text && text.length >= 25 && !/^(here'?s|sure,? (here'?s))/i.test(text)) {
      return { text, question: text, done: false, source: "ai" };
    }
  } catch {
    /* AI outage: deterministic fallback keeps the session alive */
  }
  return fallbackTurn(ctx, closing);
}
