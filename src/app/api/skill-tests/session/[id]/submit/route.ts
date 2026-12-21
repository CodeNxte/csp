import { after } from "next/server";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { awardKeyedXp } from "@/lib/awards";
import { awardXpForCompletedActivity } from "@/lib/awards";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";
import { safeRevalidatePaths } from "@/lib/cache-revalidate";
import { checkAndUnlockAchievements } from "@/lib/achievements";
import type { Prisma, RoleCatalog } from "@prisma/client";
import {
  applySessionToRoadmap,
  collectEvidence,
  evaluateMastery,
  normKey,
  strList,
  syncStageFlags,
} from "@/lib/skill-roadmap";
import {
  aiConceptRecommendations,
  aiSummarize,
  buildDeterministicGapAnalysis,
  buildExistingSkillConceptGaps,
  mergeFocusPlans,
  persistGapAnalysis,
  type GapAnalysisPerf,
  type SkillScoreAcc,
} from "@/lib/gap-analysis";
import { buildConceptAnalysis } from "@/lib/concept-eval";
import { applyPracticeProgress } from "@/lib/target-role-roadmap";
import { getRoleRowByTitle } from "@/lib/roles.server";
import {
  MASTERY_THRESHOLD,
  PRACTICE_PASS_SCORE,
} from "@/lib/testConfig";

export const runtime = "nodejs";

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function levelFor(score: number): "strong" | "good" | "developing" | "weak" | "beginner" {
  if (score >= 85) return "strong";
  if (score >= 70) return "good";
  if (score >= 50) return "developing";
  if (score >= 25) return "weak";
  return "beginner";
}

function difficultyCategory(difficulty: string | null): "basic" | "intermediate" | "advanced" {
  const d = (difficulty || "Medium").toLowerCase();
  if (["easy", "basic", "beginner"].includes(d)) return "basic";
  if (["medium", "intermediate"].includes(d)) return "intermediate";
  return "advanced";
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Test session not found");
  const body = (await req.json().catch(() => null)) as { answers?: unknown; timeSpent?: unknown } | null;

  // Validate request body
  if (!body || typeof body !== "object") {
    return fail("Invalid request body: expected JSON object with answers array", 400);
  }
  // `let` (not const): the persisted in-flight draft fallback below may
  // legitimately reassign this when the request body carries no answers.
  let bodyAnswers = asArray(body.answers);
  if (bodyAnswers.length === 0) {
    return fail("No answers provided in request body", 400);
  }
  // Validate each answer has required fields
  for (const a of bodyAnswers) {
    const rec = asRecord(a);
    if (typeof rec["questionId"] === "undefined" || typeof rec["selected"] === "undefined") {
      return fail("Each answer must have questionId and selected fields", 400);
    }
  }
  const timeSpent = typeof body.timeSpent === "number" && body.timeSpent >= 0 ? body.timeSpent : null;

  try {
    // ── Idempotent replay: an already scored session returns its result ──
    const existing = await prisma.skillTestSession.findFirst({ where: { id, userId: session.id } });
    if (!existing) return notFound("Test session not found");
    if (existing.status === "submitted") {
      const priorAnswers = asArray(existing.answers);
      return ok({
        sessionId: existing.id,
        alreadySubmitted: true,
        status: existing.status,
        skill: existing.skill,
        score: existing.score,
        correct: existing.correct,
        wrong: existing.wrong,
        unanswered: existing.unanswered,
        review: priorAnswers,
        timeSpent: existing.timeSpent,
        xpEarned: existing.xpEarned,
        submittedAt: existing.submittedAt,
      });
    }
    if (existing.status === "expired") {
      return fail("This test session has expired. Please start a new test.", 410);
    }

    // ── Atomic claim: exactly one request may score this session ────────
    const claimed = await prisma.skillTestSession.updateMany({
      where: { id, userId: session.id, status: "in_progress", totalQuestions: { gt: 0 } },
      data: { status: "submitting" },
    });
    if (claimed.count === 0) {
      const now = await prisma.skillTestSession.findFirst({
        where: { id, userId: session.id },
        select: { status: true },
      });
      if (now?.status === "submitted") {
        return ok({ sessionId: id, alreadySubmitted: true });
      }
      if (now?.status === "submitting") {
        return fail("Another submission is being processed for this session.", 409);
      }
      return fail("This test session is no longer active. Please start a new test.", 410);
    }

    const row = existing; // fields are immutable during scoring

    // ── Server-side deadline awareness (never a rejection: the timer is not
    //    trusted, answers submitted at expiry are still validly scored) ──
    const deadlinePassed = Boolean(row.deadline && new Date() > new Date(row.deadline));

    const servedIds = row.questionIds.map((qid) => Number(qid));
    const servedSet = new Set(servedIds);

    // ── Answers: request body first, persisted in-flight draft second ──
    // bodyAnswers above was already validated (questionId + selected present).
    const rowMeta = asRecord(row.answers);
    const savedAnswers: unknown[] = asArray(rowMeta["savedAnswers"]);
    if (bodyAnswers.length === 0 && savedAnswers.length > 0) {
      bodyAnswers = savedAnswers;
    }

    const answerMap = new Map<number, number>();
    for (const a of bodyAnswers) {
      const rec = asRecord(a);
      const qidRaw = rec["questionId"];
      const qid = typeof qidRaw === "number" ? qidRaw : Number(qidRaw);
      if (!Number.isSafeInteger(qid) || !servedSet.has(qid)) continue;
      const selected = typeof rec["selected"] === "number" ? rec["selected"] : Number(rec["selected"]);
      if (!Number.isInteger(selected) || selected < 0) continue;
      answerMap.set(qid, selected);
    }

    // ── One parallel wave: the graded question rows and the user context are
    //    independent reads (previously two sequential remote round-trips).
    //    The grading fetch uses a strict column select - explanation/source
    //    columns are irrelevant to scoring and stay off the wire.
    const [questions, user] = await Promise.all([
      prisma.skillQuestion.findMany({
        where: { id: { in: servedIds } },
        select: {
          id: true,
          skillName: true,
          question: true,
          options: true,
          correctAnswer: true,
          topic: true,
          difficulty: true,
        },
      }),
      prisma.user.findUnique({
        where: { id: session.id },
        select: {
          target_role: true, careerTarget: { select: { targetRole: true, skills: true, alternativeRoles: true } },
        },
      }),
    ]);
    const byId = new Map(questions.map((q) => [q.id, q]));

    // Drop selections pointing outside a question's option list.
    for (const [qid, selected] of Array.from(answerMap.entries())) {
      const q = byId.get(qid);
      if (!q || selected < 0 || selected >= q.options.length) answerMap.delete(qid);
    }

    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    const review: Record<string, unknown>[] = servedIds.map((qid, index) => {
      const q = byId.get(qid);
      if (!q) {
        return {
          questionId: qid, index, question: "(question removed)", options: [],
          selected: null, isCorrect: false, correctAnswer: null, explanation: null,
          skillName: "unknown", topic: "unknown", difficulty: "Medium",
        };
      }
      const selected = answerMap.has(qid) ? (answerMap.get(qid) as number) : null;
      const valid = selected !== null && selected < q.options.length;
      const selectedText = valid && selected !== null ? q.options[selected] : null;
      const isCorrect = selectedText === q.correctAnswer;
      if (selected === null || !valid) unanswered += 1;
      else if (isCorrect) correct += 1;
      else wrong += 1;
      return {
        questionId: qid, index, question: q.question, options: q.options,
        topic: q.topic || q.skillName, skillName: q.skillName,
        difficulty: q.difficulty, selected: valid ? selected : null,
        selectedText, isCorrect, correctAnswer: q.correctAnswer, explanation: null,
      };
    });

    const total = row.totalQuestions || servedIds.length || 1;
    // Defensive: ensure correct never exceeds total (prevents 400% bug from data inconsistency)
    const clampedCorrect = Math.min(correct, total);
    const score = Math.round((clampedCorrect / total) * 100);
    // Additional clamp to guarantee 0-100 range
    const finalScore = Math.max(0, Math.min(100, score));
    let xpEarned = clampedCorrect * 10;
    const spent = Math.max(0, Math.min(timeSpent ?? 0, 24 * 3600));

    // ── Practice domain (Main Target Role Roadmap, CORE RULE 2) ─────────
    // Practice submits feed ONLY the 50% topic benchmark: no attempt row, no
    // XP, no gap analysis, no roadmap writes, no career recalculation. The
    // official Skill Score calculations live exclusively in the Skill Test
    // Area's official path below.
    if (row.mode === "practice") {
      const practiceMeta = {
        ...rowMeta,
        savedAnswers,
        submitAnswers: bodyAnswers,
        deadlinePassed,
      } as unknown as Prisma.InputJsonValue;
      const practiceRole = row.role || user?.target_role || user?.careerTarget?.targetRole || null;

      const [practiceUpdate] = await Promise.all([
        practiceRole
          ? applyPracticeProgress({
              userId: session.id,
              targetRole: practiceRole,
              topic: row.skill,
              score: finalScore,
            }).catch((e) => {
              console.warn("[skill-tests/submit] practice progress failed:", e instanceof Error ? e.message : String(e));
              return null;
            })
          : Promise.resolve(null),
        prisma.skillTestSession.updateMany({
          where: { id, userId: session.id },
          data: {
            status: "submitted",
            answers: practiceMeta,
            score: finalScore, correct: clampedCorrect, wrong, unanswered,
            timeSpent: Math.round(spent),
            xpEarned: 0,
            submittedAt: new Date(),
          },
        }),
      ]);

      return ok({
        sessionId: id,
        status: "submitted" as const,
        mode: "practice" as const,
        skill: row.skill,
        role: row.role,
        totalQuestions: total,
        deadlinePassed,
        score: finalScore, correct: clampedCorrect, wrong, unanswered,
        // Practice benchmark decision (50%) - never an official Skill Score.
        pass: finalScore >= PRACTICE_PASS_SCORE,
        timeSpent: Math.round(spent), xpEarned: 0,
        submittedAt: new Date(),
        review,
        practiceUpdate,
        targetRole: practiceRole,
      });
    }

    // ── Per-skill scoring ───────────────────────────────────────────────
    const skillScores = new Map<string, SkillScoreAcc>();
    for (const item of review) {
      const skill = item.skillName as string || "General";
      const diff = item.difficulty as string || "Medium";
      const diffCat = difficultyCategory(diff);
      if (!skillScores.has(skill)) {
        skillScores.set(skill, { correct: 0, total: 0, basic: 0, advanced: 0, intermediate: 0, basicCorrect: 0, intermediateCorrect: 0, advancedCorrect: 0 });
      }
      const s = skillScores.get(skill)!;
      s.total += 1;
      if (item.isCorrect as boolean) s.correct += 1;
      if (diffCat === "basic") { s.basic += 1; if (item.isCorrect) s.basicCorrect += 1; }
      else if (diffCat === "intermediate") { s.intermediate += 1; if (item.isCorrect) s.intermediateCorrect += 1; }
      else { s.advanced += 1; if (item.isCorrect) s.advancedCorrect += 1; }
    }

    const skillPerformance: GapAnalysisPerf[] = Array.from(skillScores.entries())
      .map(([skillName, data]) => ({
        skill: skillName,
        basicScore: data.basic > 0 ? Math.round((data.basicCorrect / data.basic) * 100) : null,
        intermediateScore: data.intermediate > 0 ? Math.round((data.intermediateCorrect / data.intermediate) * 100) : null,
        advancedScore: data.advanced > 0 ? Math.round((data.advancedCorrect / data.advanced) * 100) : null,
        overallScore: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
        totalQuestions: data.total,
        correct: data.correct,
        level: levelFor(data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0),
      }))
      .sort((a, b) => b.overallScore - a.overallScore);

    // ── Difficulty breakdown ────────────────────────────────────────────
    const difficultyBreakdown = {
      basic: { total: 0, correct: 0 },
      intermediate: { total: 0, correct: 0 },
      advanced: { total: 0, correct: 0 },
    };
    for (const item of review) {
      const diffCat = difficultyCategory(item.difficulty as string);
      difficultyBreakdown[diffCat].total += 1;
      if (item.isCorrect as boolean) difficultyBreakdown[diffCat].correct += 1;
    }
    const difficultyScores = Object.fromEntries(
      Object.entries(difficultyBreakdown).map(([level, data]) => [
        level, data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
      ]),
    );

    // ── Mistake analysis ────────────────────────────────────────────────
    const mistakes = review
      .filter((item) => !(item.isCorrect as boolean))
      .map((item) => ({
        skill: item.skillName as string,
        topic: item.topic as string,
        difficulty: item.difficulty as string,
        question: item.question as string,
        userAnswer: (item.selectedText as string) || "Unanswered",
        correctAnswer: item.correctAnswer as string,
      }));

    const mistakeAnalysis = new Map<string, Map<string, { count: number; questions: string[] }>>();
    for (const m of mistakes) {
      const skillKey = m.skill;
      const topicKey = m.topic;
      if (!mistakeAnalysis.has(skillKey)) mistakeAnalysis.set(skillKey, new Map());
      if (!mistakeAnalysis.get(skillKey)!.has(topicKey)) {
        mistakeAnalysis.get(skillKey)!.set(topicKey, { count: 0, questions: [] });
      }
      const entry = mistakeAnalysis.get(skillKey)!.get(topicKey)!;
      entry.count += 1;
      entry.questions.push(m.question);
    }
    const mistakeAggregation = Array.from(mistakeAnalysis.entries()).map(([skill, topics]) => ({
      skill,
      weakTopics: Array.from(topics.entries()).map(([topic, data]) => ({
        topic, mistakes: data.count, questions: data.questions.slice(0, 3),
      })).sort((a, b) => b.mistakes - a.mistakes),
    })).sort((a, b) => b.weakTopics.reduce((s2, t) => s2 + t.mistakes, 0) - a.weakTopics.reduce((s2, t) => s2 + t.mistakes, 0));

    // ── Target-role context (from the user row fetched above) ───────────
    const targetRoleParam = user?.target_role || user?.careerTarget?.targetRole;

    const isFinalAssessment =
      row.skill === "final-assessment" ||
      rowMeta["finalAssessment"] === true ||
      rowMeta["isFinal"] === true ||
      total === 50;

    const testType =
      (rowMeta["testType"] as string) ||
      (isFinalAssessment
        ? "50-Mark Final Test"
        : rowMeta["roadmapEvaluation"]
          ? "Roadmap Evaluation"
          : rowMeta["isCustom"]
            ? "Custom User Skill Test"
            : rowMeta["isRegenerated"]
              ? "Regenerated Gap Test"
              : "First-Time");

    const weakTopicsList = Array.from(
      new Set(mistakes.map((m) => m.topic).filter(Boolean)),
    );
    const marksObtained = `${correct} / ${total}`;
    const passStatus = finalScore >= 80 ? "Passed" : "Needs Practice";

    // ── Finalise the session row (status submitted + scored fields) ─────
    const metaForPersistence = {
      ...rowMeta,
      savedAnswers,            // keep in-flight draft for audit
      submitAnswers: bodyAnswers,
      deadlinePassed,
      testType,
      marksObtained,
      totalMarks: total,
      percentageScore: `${finalScore}%`,
      passStatus,
      weakTopicsIdentified: weakTopicsList,
      isFinal: isFinalAssessment,
      review,
      mistakeAnalysis: mistakeAggregation,
    } as unknown as Prisma.InputJsonValue;

    // The cached role-catalog read is independent of the session finalisation
    // write - both previously ran strictly sequentially (two round-trips).
const nowSubmitted = new Date();
    const timeSpentRounded = Math.round(spent);
    const [_, roleData] = await Promise.all([
      prisma.skillTestSession.updateMany({
        where: { id, userId: session.id },
        data: {
          status: "submitted",
          answers: metaForPersistence,
          score: finalScore, correct: clampedCorrect, wrong, unanswered,
          timeSpent: timeSpentRounded,
          xpEarned,
          submittedAt: nowSubmitted,
        },
      }),
      targetRoleParam ? getRoleRowByTitle(targetRoleParam) : Promise.resolve<RoleCatalog | null>(null),
    ]);

    const updated = {
      ...row,
      status: "submitted",
      answers: metaForPersistence,
      score,
      correct,
      wrong,
      unanswered,
      timeSpent: timeSpentRounded,
      xpEarned,
      submittedAt: nowSubmitted,
    };

    // ── Best-effort side effects (XP, attempts, activity) + roadmap item
    //    completion, all independent of each other → one concurrent wave.
    //    Previously: attempt → activity → award → roadmap, four strictly
    //    sequential awaits on the response path.
    const attemptWrite = prisma.assessmentAttempt.create({
      data: {
        userId: session.id,
        type: isFinalAssessment ? "skill_final" : "skill",
        name: isFinalAssessment
          ? `${row.role || row.skill} 50-Mark Final Test`
          : `${row.role || row.skill} ${testType}`,
        topic: row.skill,
        difficulty: row.difficulty,
        score,
        accuracy: score,
        questions: total,
        correct,
        wrong,
        duration: Math.round(spent / 60),
        status: "completed",
        meta: {
          isFinal: isFinalAssessment,
          testType,
          marksObtained,
          totalMarks: total,
          percentageScore: score,
          passStatus,
          weakTopicsIdentified: weakTopicsList,
          skillPerformance,
          difficultyScores,
          mistakes: mistakeAnalysis,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    const activityWrite = prisma.userActivity.create({
      data: {
        userId: session.id, type: "skill_test",
        detail: `Completed ${row.skill} skill test with score ${finalScore}%`,
        module: "Skill Engine", score: finalScore, duration: String(Math.round(spent / 60)), status: "success",
      },
    });

    let roadmapUpdate: { applied: boolean; itemId: number | null; itemStatus: string | null; pass: boolean } = {
      applied: false, itemId: null, itemStatus: null, pass: false,
    };

    if (isFinalAssessment) {
      // The final award changes the reported xpEarned, so it stays an awaited
      // dependency of the payload; the attempt/activity writes ride along.
      const [finalAward] = await Promise.all([
        awardXpForCompletedActivity({
          userId: session.id,
          activityType: "skill_final_test",
          attemptId: id,
          score: finalScore,
          metadata: {
            role: row.role,
            skill: row.skill,
          },
        }).catch(() => null),
        Promise.all([attemptWrite, activityWrite]).catch(() => undefined),
      ]);
      if (finalAward) xpEarned = finalAward.awarded;
    } else {
      const xpWrite = xpEarned > 0
        ? awardKeyedXp({
            userId: session.id,
            type: "skill_test",
            amount: xpEarned,
            idempotencyKey: `skill:${id}`,
            streak: true,
          })
        : null;
      const roadmapWrite = applySessionToRoadmap(session.id, id, row.skill, finalScore, { isFinal: false })
        .catch((e) => {
          console.warn("[skill-tests/submit] roadmap application failed:", e instanceof Error ? e.message : String(e));
          return null;
        });
      const [, application] = await Promise.all([
        Promise.all([attemptWrite, activityWrite, xpWrite ?? Promise.resolve()]).catch(() => undefined),
        roadmapWrite,
      ]);
      if (application) {
        roadmapUpdate = {
          applied: true,
          itemId: application.itemId,
          itemStatus: application.itemStatus,
          pass: application.pass,
        };
      }
    }

    // ── Deterministic gap analysis (AI adds commentary only) ────────────
    let gapRecord: { id: number; version: number; type: string; masteryStatus: string | null; summary: string } | null = null;
    let roleReadiness: Record<string, unknown> | null = null;
    // Per-submission auto analysis surfaced by the Skill Test Area:
    // regeneratred focus topics + AI-written recommendations.
    let aiGapSuggestions: {
      focusPlan: Array<{ concept: string; skill: string; status: string; wrong: number; score: number; priority: number; reason: string }>;
      recommendations: Array<{ skill: string; concept: string; whyNeedsAttention: string; whatToFocusOn: string; howToDemonstrateImprovement: string }>;
      usedAI: boolean;
    } | null = null;
    // Custom skill-test roadmap rebuild outcome for THIS attempt (every
    // official loop iteration re-focuses the roadmap; null when never built).
    const adaptiveRoadmap: { created: boolean; version: number | null; roadmapId: number | null; skippedReason: string | null } | null = null;
    let masteryCycle: {
      achieved: boolean;
      evaluated: boolean;
      threshold: number;
      finalScore: number;
      finalMet: boolean;
      essentialsMet: boolean;
      essentialStatus: Array<{ skill: string; score: number | null; questions: number | null; qualifies: boolean }>;
      reasons: string[];
      adaptiveRoadmap: { created: boolean; version: number | null; roadmapId: number | null; skippedReason: string | null } | null;
    } = {
      achieved: false,
      evaluated: false,
      threshold: MASTERY_THRESHOLD,
      finalScore: finalScore,
      finalMet: false,
      essentialsMet: false,
      essentialStatus: [],
      reasons: [],
      adaptiveRoadmap: null,
    };

    if (targetRoleParam && roleData) {
      try {
        // Existing latest evidence across all persisted submissions.
        const evidence = await collectEvidence(session.id);
        const existingScores = new Map<string, number>();
        for (const [key, e] of evidence.bySkill) existingScores.set(key, e.score);

        const deterministic = buildDeterministicGapAnalysis(
          roleData,
          targetRoleParam,
          skillPerformance,
          existingScores,
          isFinalAssessment,
        );

        // ── Auto analysis on every submission (CORE RULE 3) ──────────────
        // Deterministic concept analysis of THIS attempt's review → per-skill
        // weak concepts (A-form) → merged cross-skill focus plan → AI-written
        // recommendations, id-validated against the deterministic concepts.
        // The AI never produces scores; the deterministic plan stays
        // authoritative and no opt-in step is needed.
        const conceptAnalysis = buildConceptAnalysis(review.map((q) => ({
          skillName: (q.skillName as string) || "General",
          topic: (q.topic as string | null) ?? null,
          difficulty: (q.difficulty as string | null) ?? null,
          question: q.question as string,
          options: (q.options as string[] | null) ?? undefined,
          answered: q.selected !== null,
          isCorrect: q.isCorrect as boolean,
          userAnswer: (q.selectedText as string | null) ?? null,
          correctAnswer: (q.correctAnswer as string | null) ?? null,
        })));
        const existingSkillGaps = buildExistingSkillConceptGaps(conceptAnalysis);
        const focusPlan = mergeFocusPlans(existingSkillGaps);

        // AI summary/commentary; numbers never change. Summary and concept
        // recommendations are independent AI asks - one parallel wave keeps
        // the extra call off the submission latency path.
        const [ai, aiRecs] = await Promise.all([
          aiSummarize({
            targetRole: targetRoleParam,
            isFinal: isFinalAssessment,
            assessedCount: deterministic.items.length,
            gapsCount: deterministic.items.filter((i) => (i.gap as number) > 0).length,
            skillLine: skillPerformance.map((sp) => `${sp.skill} ${sp.overallScore}%`).join(", "),
          }),
          aiConceptRecommendations({
            targetRole: targetRoleParam,
            focusPlan,
            skills: skillPerformance.map((sp) => ({ skill: sp.skill, overallScore: sp.overallScore })),
            existingGaps: existingSkillGaps.map((g) => ({
              skill: g.skill,
              weakConcepts: g.weakConcepts,
              insufficientConcepts: g.insufficientConcepts,
            })),
            isFinal: isFinalAssessment,
          }),
        ]);

        // Deterministic three-pillar snapshots derived from the B-form items -
        // these populated pillar fields previously never reached the report.
        const strengths = deterministic.items
          .filter((i) => i.status === "demonstrated")
          .map((i) => ({
            skill: i.skill as string,
            score: i.currentScore as number,
            status: "verified",
          }));
        const weaknesses = deterministic.items
          .filter((i) => i.status === "needs_improvement")
          .map((i) => {
            const gap = existingSkillGaps.find((g) => normKey(g.skill) === normKey(i.skill as string));
            return {
              skill: i.skill as string,
              score: i.currentScore as number,
              targetScore: i.requiredLevel as number,
              weakConcepts: gap?.weakConcepts ?? [],
              studySuggestion: focusPlan.find((f) => normKey(f.skill) === normKey(i.skill as string))?.reason ?? "",
            };
          });
        const missingRoleSkills = deterministic.items
          .filter((i) => i.status === "not_assessed")
          .map((i) => ({
            skill: i.skill as string,
            category: i.source as string,
            priority: i.priority as string,
            targetScore: i.requiredLevel as number,
          }));
        aiGapSuggestions = {
          focusPlan: focusPlan.map((f) => ({
            concept: f.concept,
            skill: f.skill,
            status: f.status as string,
            wrong: f.wrong,
            score: f.score,
            priority: f.priority,
            reason: f.reason,
          })),
          recommendations: aiRecs.recommendations,
          usedAI: aiRecs.usedAI || ai.usedAI,
        };

        // roleReadiness snapshot (essential coverage) - kept for the UI.
        const essentialSkills = strList(roleData.essentialSkills);
        const nor = (v: string) => normKey(v);
        const essentialRows = essentialSkills.map((rs) => {
          const target = nor(rs);
          const match = skillPerformance.find((s2) => normKey(s2.skill) === target);
          const scoreRow = match ? match.overallScore : existingScores.get(target) ?? 0;
          return { skill: rs, score: scoreRow, requiredLevel: 80, gap: Math.max(0, 80 - scoreRow), level: levelFor(scoreRow) };
        });
        const essentialCoverage = essentialRows.length > 0
          ? Math.round(
              essentialRows.reduce((acc, s2) => acc + Math.min(1, s2.score / 80), 0) / essentialRows.length * 100,
            )
          : 0;
        roleReadiness = {
          targetRole: targetRoleParam,
          essentialRows,
          essentialCoverage,
          overallReadiness: essentialCoverage,
        };

        // ── Mastery evaluation on the final only ────────────────────────
        let masteryStatus: string | null = null;
        if (isFinalAssessment) {
          const evaluation = evaluateMastery(roleData, finalScore, evidence);
          masteryCycle = {
            achieved: evaluation.achieved,
            evaluated: true,
            threshold: MASTERY_THRESHOLD,
            finalScore: finalScore,
            finalMet: evaluation.finalMet,
            essentialsMet: evaluation.essentialsMet,
            essentialStatus: evaluation.essentialStatus,
            reasons: evaluation.reasons,
            adaptiveRoadmap: null,
          };
          masteryStatus = evaluation.achieved ? "achieved" : evaluation.criticalGapBlocked ? "blocked" : "not_reached";
        }

        gapRecord = await persistGapAnalysis({
          userId: session.id,
          targetRole: targetRoleParam,
          assessmentRef: id,
          isFinal: isFinalAssessment,
          masteryStatus,
          // Provenance of the merged record: AI contributed when either the
          // summary or the id-validated recommendations were written.
          source: ai.usedAI || aiRecs.usedAI ? "ai" : "deterministic",
          overallReadiness: deterministic.overallReadiness,
          items: deterministic.items,
          summary: ai.summary ?? deterministic.summary,
          skillPerformance,
          mistakes: mistakeAggregation,
          roleReadiness,
          strengths,
          weaknesses,
          missingRoleSkills,
          existingSkillGaps,
          focusPlan,
          aiRecommendations: aiRecs.recommendations,
        }).then(async (record) => {
          // Closed-loop marker (final only): once verified mastery is achieved
          // the loop is finished - the absorbing state the regeneration below
          // honours for any stale loop session.
          if (isFinalAssessment && masteryCycle.achieved) {
            await prisma.userActivity
              .create({
                data: {
                  userId: session.id,
                  type: "mastery_cycle_complete",
                  detail: `${MASTERY_THRESHOLD}% mastery achieved for ${targetRoleParam} - skill verified at ${finalScore}%`,
                  module: "Skill Engine",
                  score: finalScore,
                  status: "success",
                },
              })
              .catch(() => null);
          }
          // Fire-and-forget: badges evaluate from the persisted record the
          // moment this completes (skill_mastery among them) - never blocks.
          void checkAndUnlockAchievements(session.id).catch((e) =>
            console.warn(
              "[skill-tests/submit] achievement evaluation failed:",
              e instanceof Error ? e.message : String(e),
            ),
          );
          return record;
        });
      } catch (e) {
        console.warn("[skill-tests/submit] gap analysis failed:", e instanceof Error ? e.message : String(e));
      }
    }

    // User-Driven Custom Tests: Automatic secondary roadmap generation on every
    // submission has been stopped. Users control progression through the
    // sequence: complete a stage's Finalized 50-Mark Exam, then build the
    // next stage with the inline Stage Builder in the Skill Test Roadmap.
    if (isFinalAssessment && masteryCycle.achieved) {
      await prisma.userActivity
        .create({
          data: {
            userId: session.id,
            type: "mastery_cycle_complete",
            detail: `${MASTERY_THRESHOLD}% mastery achieved for ${targetRoleParam} - skill verified at ${score}%`,
            module: "Skill Engine",
            score,
            status: "success",
          },
        })
        .catch(() => null);
    }

    // ── Structured report (History "View Report" / Gap Analysis) ─────────
    // Persisted on the session so a report click never has to re-derive
    // anything: topic-wise performance scoped to mustHave/goodToHave/
    // coreTopics, the AI-identified weakTopics array and the AI retest
    // recommendation.
    const stageCategoryItems = row.roadmapId
      ? await prisma.roadmapItem
          .findMany({
            where: { initialRoadmapId: row.roadmapId },
            select: { skillName: true, category: true },
          })
          .catch(() => [])
      : [];
    const categoryBySkill = new Map(stageCategoryItems.map((it) => [normKey(it.skillName), it.category]));
    // Stage + attempt identity: every report permanently carries the unique
    // stage ID and its own test attempt ID/counter so History "View Report"
    // and Gap Analysis track exactly one (stage, attempt) pair.
    const reportStage = row.roadmapId
      ? await prisma.initialSkillRoadmap
          .findUnique({
            where: { id: row.roadmapId },
            select: { stageCode: true, stageNumber: true },
          })
          .catch(() => null)
      : null;
    const reportTestCode = `TST-${String(row.id).padStart(6, "0")}`;
    const aiRetestRecommendation =
      aiGapSuggestions?.recommendations?.[0]?.whatToFocusOn ??
      aiGapSuggestions?.recommendations?.[0]?.whyNeedsAttention ??
      null;
    const reportData = {
      generatedAt: new Date().toISOString(),
      testId: reportTestCode,
      testCode: reportTestCode,
      attemptNo: row.attemptNo,
      stageId: row.roadmapId,
      stageCode: reportStage?.stageCode ?? null,
      stageNumber: reportStage?.stageNumber ?? null,
      testType,
      isFinal: isFinalAssessment,
      score: finalScore,
      totalMarks: total,
      marksObtained,
      passStatus,
      topicPerformance: skillPerformance.map((sp) => ({
        skill: sp.skill,
        category: categoryBySkill.get(normKey(sp.skill)) ?? null,
        overallScore: sp.overallScore,
        level: sp.level,
        totalQuestions: sp.totalQuestions,
        correct: sp.correct,
      })),
      weakTopics: weakTopicsList,
      aiRetestRecommendation,
      focusPlan: aiGapSuggestions?.focusPlan ?? [],
      recommendations: aiGapSuggestions?.recommendations ?? [],
    } as unknown as Prisma.InputJsonValue;
    await prisma.skillTestSession
      .updateMany({ where: { id, userId: session.id }, data: { reportData } })
      .catch(() => null);

    // Stage flags: unlock the Finalized 50-Mark Exam when every child test of
    // the stage is complete; mark the stage COMPLETED once its exam is done.
    await syncStageFlags(session.id, row.roadmapId ?? null).catch(() => null);

    const payload = {
      sessionId: updated.id,
      status: updated.status,
      // Official Skill Test Area path - every field below feeds the 100-score
      // mastery loop; practice submissions returned much earlier in this route.
      mode: "official" as const,
      skill: updated.skill,
      role: updated.role,
      difficulty: updated.difficulty,
      totalQuestions: updated.totalQuestions,
      isFinal: isFinalAssessment,
      deadlinePassed,
      score: finalScore, correct: clampedCorrect, wrong, unanswered,
      marksObtained,
      totalMarks: total,
      percentageScore: `${finalScore}%`,
      passStatus,
      testType,
      weakTopicsIdentified: weakTopicsList,
      // Official test result: passing benchmark is 50% or passed status
      pass: passStatus === "Passed" || finalScore >= 50,
      timeSpent: updated.timeSpent, xpEarned, submittedAt: updated.submittedAt,
      review,
      skillPerformance,
      difficultyScores,
      mistakeAnalysis: mistakeAggregation,
      roleReadiness,
      roadmapUpdate,
      gapAnalysis: gapRecord,
      masteryCycle: masteryCycle.evaluated ? masteryCycle : null,
      adaptiveRoadmap,
      aiGapSuggestions,
      targetRole: targetRoleParam,
    };

    // Stage-2 contract: the final Skill Score and Career Score must update on
    // submission. The recalculation reads the attempt row written above;
    // running after the response keeps the submission latency unchanged.
    after(async () => {
      try {
        await recalculateAndPersistCareerScore(session.id);
        safeRevalidatePaths(["/dashboard", "/career-score", "/leaderboard", "/skills"]);
      } catch (e) {
        console.warn(
          "[skill-tests/submit] career score recalculation failed:",
          e instanceof Error ? e.message : String(e),
        );
      }
    });

    return ok(payload);
  } catch (e) {
    return prismaError(e);
  }
}
