export interface CareerScorePillars {
  skillScore: number;
  atsScore: number;
  communicationScore: number;
  aptitudeScore: number;
}

export interface PillarDiagnostic {
  key: "skill" | "ats" | "communication" | "aptitude";
  label: string;
  score: number;
  weightLabel: string;
  status: "Strong" | "Developing" | "Needs Focus";
  href: string;
  actionLabel: string;
  detail: string;
}

export function clampScore(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
}

/**
 * Authoritative CareerScore™ formula:
 * round(Skill * 0.5 + avg(ATS, Communication, Aptitude) * 0.5)
 */
export function computeCareerScore(pillars: CareerScorePillars): number {
  const skill = clampScore(pillars.skillScore);
  const ats = clampScore(pillars.atsScore);
  const comm = clampScore(pillars.communicationScore);
  const apt = clampScore(pillars.aptitudeScore);
  const secondaryAvg = (ats + comm + apt) / 3;
  return clampScore(skill * 0.5 + secondaryAvg * 0.5);
}

export function getReadinessStatus(score: number): {
  label: string;
  tone: "success" | "blue" | "warning" | "error";
  summary: string;
} {
  const s = clampScore(score);
  if (s >= 80) {
    return {
      label: "Interview Ready",
      tone: "success",
      summary:
        "All four career pillars show strong readiness. Keep sharpening advanced system design and timed interview fluency.",
    };
  }
  if (s >= 65) {
    return {
      label: "Strong Momentum",
      tone: "blue",
      summary:
        "You have a solid baseline across core skills and resume alignment. Lifting your lowest pillar will unlock top-tier readiness.",
    };
  }
  if (s >= 45) {
    return {
      label: "Building Foundation",
      tone: "warning",
      summary:
        "Core competencies are emerging. Focus on completing Skill Engine topic checks and tightening ATS keyword alignment.",
    };
  }
  return {
    label: "Early Baseline",
    tone: "error",
    summary:
      "Start with a Resume ATS check, Stage 1 Skill Engine assessments, and a timed Aptitude sprint to establish your telemetry.",
  };
}

export function buildPillarDiagnostics(pillars: CareerScorePillars): {
  overallScore: number;
  status: ReturnType<typeof getReadinessStatus>;
  pillars: PillarDiagnostic[];
  highestLeverage: PillarDiagnostic;
  strengths: PillarDiagnostic[];
  focusAreas: PillarDiagnostic[];
} {
  const overallScore = computeCareerScore(pillars);
  const status = getReadinessStatus(overallScore);

  const classify = (score: number): "Strong" | "Developing" | "Needs Focus" =>
    score >= 70 ? "Strong" : score >= 50 ? "Developing" : "Needs Focus";

  const list: PillarDiagnostic[] = [
    {
      key: "skill",
      label: "Skill Score",
      score: clampScore(pillars.skillScore),
      weightLabel: "50% Weight",
      status: classify(pillars.skillScore),
      href: "/skills",
      actionLabel: "Improve Skills",
      detail: "Derived from 30-mark topic tests and 50-mark Final Exams in Skill Engine.",
    },
    {
      key: "ats",
      label: "Resume ATS",
      score: clampScore(pillars.atsScore),
      weightLabel: "16.7% Weight",
      status: classify(pillars.atsScore),
      href: "/ats-check",
      actionLabel: "Scan Resume",
      detail: "Your highest verified Dual-Mode ATS parser and keyword fit score.",
    },
    {
      key: "communication",
      label: "Communication",
      score: clampScore(pillars.communicationScore),
      weightLabel: "16.7% Weight",
      status: classify(pillars.communicationScore),
      href: "/voice",
      actionLabel: "Practice Speaking",
      detail: "Evaluated from AI Interview Studio transcripts, Speaking Mocks, and Speed Drills.",
    },
    {
      key: "aptitude",
      label: "Aptitude",
      score: clampScore(pillars.aptitudeScore),
      weightLabel: "16.7% Weight",
      status: classify(pillars.aptitudeScore),
      href: "/aptitude",
      actionLabel: "Drill Aptitude",
      detail: "Timed Quantitative, Logical Reasoning, and Verbal Ability accuracy.",
    },
  ];

  // Highest leverage: Skill carries 50% weight, otherwise lowest pillar score
  const sortedByLeverage = [...list].sort((a, b) => {
    const gainA = (100 - a.score) * (a.key === "skill" ? 0.5 : 0.167);
    const gainB = (100 - b.score) * (b.key === "skill" ? 0.5 : 0.167);
    return gainB - gainA;
  });

  const strengths = list.filter((p) => p.score >= 70);
  const focusAreas = list.filter((p) => p.score < 70).sort((a, b) => a.score - b.score);

  return {
    overallScore,
    status,
    pillars: list,
    highestLeverage: sortedByLeverage[0],
    strengths,
    focusAreas,
  };
}
