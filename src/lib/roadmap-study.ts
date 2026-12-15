export interface StudyContent {
  whatToStudy: string;
  keyConcepts: string[];
  subTopics: string[];
  actionableNotes: string;
  htmlContent: string;
}

/** Deterministic high-quality study content fallback when AI is offline or rate-limited. */
export function generateDeterministicStudyContent(skillName: string, level: "Basic" | "Intermediate" | "Advanced", targetRole: string): StudyContent {
  const cleanSkill = skillName.trim();
  const title = cleanSkill.charAt(0).toUpperCase() + cleanSkill.slice(1);

  let whatToStudy = `Master ${title} fundamentals, core mental models, and foundational building blocks required for ${targetRole}.`;
  let keyConcepts = [
    `Core Syntax & Principles of ${title}`,
    "Execution Lifecycle & Core Data Flow",
    "Standard Library & Common Built-in APIs",
    "Error Handling and Debugging Fundamentals",
  ];
  let subTopics = [
    `${title} Environment Setup`,
    "Fundamental Primitives & Types",
    "Control Flow & Operations",
    "Basic I/O & Module Structure",
  ];
  let actionableNotes = `Focus on practical coding exercises with ${title}. Practice writing clean, idiomatic code and study common MCQ interview patterns for junior to mid-level ${targetRole} positions.`;

  if (level === "Intermediate") {
    whatToStudy = `Deepen your knowledge of ${title} with practical application, state management, asynchronous patterns, and testing in production ${targetRole} environments.`;
    keyConcepts = [
      "Asynchronous Execution & Concurrency",
      "State Management & Data Persistence",
      "Modular Architecture & Clean Code Design",
      "Automated Unit & Integration Testing",
    ];
    subTopics = [
      "Advanced APIs & Standard Workflows",
      "Optimizing Memory & Execution Efficiency",
      "Integration with Relational & Document Stores",
      "Edge Case Handling & Boundary Validation",
    ];
    actionableNotes = `Build real-world micro-services or UI modules using ${title}. Be prepared for technical interview questions on performance trade-offs, debugging complex race conditions, and writing testable units.`;
  } else if (level === "Advanced") {
    whatToStudy = `Attain senior-level engineering depth in ${title}, focusing on system scalability, high-throughput optimization, security hardening, and resilient distributed patterns.`;
    keyConcepts = [
      "High-Throughput Optimization & Benchmarking",
      "Security Hardening & Vulnerability Mitigation",
      "Distributed Systems Integration & Fault Tolerance",
      "Architectural Trade-offs & Profiling",
    ];
    subTopics = [
      "Memory Profiling & Bottleneck Identification",
      "Zero-Downtime Deployment & CI/CD Pipelines",
      "Advanced Concurrency & Scalability Patterns",
      "Enterprise Design Patterns & Mentorship",
    ];
    actionableNotes = `Examine open-source production codebases utilizing ${title}. Practice explaining architectural trade-offs, system design choices, and reliability engineering to senior engineering panels.`;
  }

  const htmlContent = `
<div class="study-guide space-y-4 text-text">
  <div class="p-3.5 rounded-xl border border-successHi/20 bg-successHi/[0.04]">
    <h4 class="font-bold text-sm text-[#1D4ED8] mb-1 flex items-center gap-1.5">
      <span>📘 What to Study (${level} Level)</span>
    </h4>
    <p class="text-xs leading-relaxed text-muted">${whatToStudy}</p>
  </div>
  <div>
    <h4 class="font-semibold text-xs uppercase tracking-wider text-text mb-2">💡 Key Concepts</h4>
    <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
      ${keyConcepts.map((kc) => `<li class="flex items-start gap-2 p-2 rounded-lg border border-border/60 bg-bgSurfaceHi/40"><span class="text-successHi font-bold">•</span><span class="text-text">${kc}</span></li>`).join("")}
    </ul>
  </div>
  <div>
    <h4 class="font-semibold text-xs uppercase tracking-wider text-text mb-2">📌 Core Sub-Topics</h4>
    <div class="flex flex-wrap gap-1.5">
      ${subTopics.map((st) => `<span class="px-2.5 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]/80">${st}</span>`).join("")}
    </div>
  </div>
  <div class="p-3 rounded-xl border border-border/80 bg-bgSurfaceHi/60">
    <h4 class="font-semibold text-xs uppercase tracking-wider text-[#1D4ED8] mb-1.5">📝 Actionable Study Notes & Practice Guide</h4>
    <p class="text-xs leading-relaxed text-muted">${actionableNotes}</p>
  </div>
</div>
`.trim();

  return {
    whatToStudy,
    keyConcepts,
    subTopics,
    actionableNotes,
    htmlContent,
  };
}

/** Generates rich AI study content for a roadmap topic, falling back seamlessly if AI is unavailable. */
export async function generateRoadmapStudyContent(
  skillName: string,
  level: "Basic" | "Intermediate" | "Advanced",
  targetRole: string,
): Promise<StudyContent> {
  const fallback = generateDeterministicStudyContent(skillName, level, targetRole);

  try {
    const prompt = `You are a Principal Engineering Mentor. Generate structured study content for the skill "${skillName}" at the "${level}" progression level for a student targeting the role "${targetRole}".
Return ONLY a valid JSON object with the following schema:
{
  "whatToStudy": "A clear, detailed 2-3 sentence overview of what to study",
  "keyConcepts": ["Concept 1", "Concept 2", "Concept 3", "Concept 4"],
  "subTopics": ["Sub-topic 1", "Sub-topic 2", "Sub-topic 3", "Sub-topic 4"],
  "actionableNotes": "A structured paragraph with actionable study notes, syntax advice, and exam tips"
}`;

    const { generateJson } = await import("@/lib/ai");
    const { WHITELIST_MODELS } = await import("@/lib/puter-ai-router");
    const parsed = await generateJson<Partial<StudyContent>>([{ text: prompt }], {
      model: WHITELIST_MODELS.GEMINI_3_5_FLASH_LITE,
    });
    if (!parsed) return fallback;

    if (
      typeof parsed.whatToStudy === "string" &&
      Array.isArray(parsed.keyConcepts) &&
      Array.isArray(parsed.subTopics) &&
      typeof parsed.actionableNotes === "string"
    ) {
      const whatToStudy = parsed.whatToStudy;
      const keyConcepts = parsed.keyConcepts.map(String).slice(0, 5);
      const subTopics = parsed.subTopics.map(String).slice(0, 5);
      const actionableNotes = parsed.actionableNotes;

      const htmlContent = `
<div class="study-guide space-y-4 text-text">
  <div class="p-3.5 rounded-xl border border-successHi/20 bg-successHi/[0.04]">
    <h4 class="font-bold text-sm text-[#1D4ED8] mb-1 flex items-center gap-1.5">
      <span>📘 What to Study (${level} Level)</span>
    </h4>
    <p class="text-xs leading-relaxed text-muted">${whatToStudy}</p>
  </div>
  <div>
    <h4 class="font-semibold text-xs uppercase tracking-wider text-text mb-2">💡 Key Concepts</h4>
    <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
      ${keyConcepts.map((kc) => `<li class="flex items-start gap-2 p-2 rounded-lg border border-border/60 bg-bgSurfaceHi/40"><span class="text-successHi font-bold">•</span><span class="text-text">${kc}</span></li>`).join("")}
    </ul>
  </div>
  <div>
    <h4 class="font-semibold text-xs uppercase tracking-wider text-text mb-2">📌 Core Sub-Topics</h4>
    <div class="flex flex-wrap gap-1.5">
      ${subTopics.map((st) => `<span class="px-2.5 py-1 rounded-full text-xs font-medium bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]/80">${st}</span>`).join("")}
    </div>
  </div>
  <div class="p-3 rounded-xl border border-border/80 bg-bgSurfaceHi/60">
    <h4 class="font-semibold text-xs uppercase tracking-wider text-[#1D4ED8] mb-1.5">📝 Actionable Study Notes & Practice Guide</h4>
    <p class="text-xs leading-relaxed text-muted">${actionableNotes}</p>
  </div>
</div>
`.trim();

      return {
        whatToStudy,
        keyConcepts,
        subTopics,
        actionableNotes,
        htmlContent,
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}
