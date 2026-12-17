import fs from "fs";
import path from "path";

export const INTERVIEW_QUESTION_CATEGORIES = [
  "Behavioral",
  "Frontend Engineering",
  "Backend & APIs",
  "Databases & SQL",
  "System Design",
  "Data Structures & Algorithms",
  "Cloud & DevOps",
  "AI & Machine Learning",
  "General HR",
] as const;

export interface StaticInterviewQuestion {
  id: number;
  question: string;
  role: string;
  skill: string | null;
  category: string;
  difficulty: string;
  kind: "Technical" | "HR";
  intent?: string | null;
  tips: string | null;
  sampleAnswer: string | null;
}

const DEFAULT_BANK: StaticInterviewQuestion[] = [
  {
    id: 1,
    question: "Tell me about a complex technical bug you debugged end-to-end and what tooling helped you isolate it.",
    role: "Software Engineer",
    skill: "Debugging",
    category: "Behavioral",
    difficulty: "Medium",
    kind: "HR",
    tips: "Use STAR format and highlight root-cause analysis plus the regression test you added.",
    sampleAnswer: "Outline how logs/profiling narrowed the bottleneck, the fix shipped, and monitoring added.",
  },
  {
    id: 2,
    question: "How do React Server Components differ from Client Components in Next.js App Router?",
    role: "Frontend Developer",
    skill: "React / Next.js",
    category: "Frontend Engineering",
    difficulty: "Medium",
    kind: "Technical",
    tips: "Contrast bundle size, data-fetching access, hooks usage, and hydration boundaries.",
    sampleAnswer: "Server Components execute exclusively on the server with zero client JS, while Client Components enable interactivity and hooks.",
  },
  {
    id: 3,
    question: "How would you design an idempotent payment webhook handler in a relational database?",
    role: "Backend Engineer",
    skill: "PostgreSQL",
    category: "Backend & APIs",
    difficulty: "Hard",
    kind: "Technical",
    tips: "Mention signature verification, unique event ID constraint, and transactional state updates.",
    sampleAnswer: "Verify HMAC signature first, insert provider_event_id with a unique constraint inside a transaction, and skip duplicates.",
  },
  {
    id: 4,
    question: "Explain indexing strategies in PostgreSQL and when a composite index outperforms single-column indexes.",
    role: "Full Stack Developer",
    skill: "SQL",
    category: "Databases & SQL",
    difficulty: "Medium",
    kind: "Technical",
    tips: "Discuss leftmost prefix rule, selectivity, and write-amplification trade-offs.",
    sampleAnswer: "Composite indexes match equality filters followed by range/sort columns in a single B-Tree scan.",
  },
  {
    id: 5,
    question: "Design a rate limiter for a public API gateway handling 50k requests/second.",
    role: "Backend Engineer",
    skill: "System Design",
    category: "System Design",
    difficulty: "Hard",
    kind: "Technical",
    tips: "Compare token bucket vs sliding window log and discuss Redis Lua atomicity.",
    sampleAnswer: "Use Redis token-bucket scripts keyed by client/IP with graceful 429 Retry-After headers.",
  },
];

function loadInterviewBank(): StaticInterviewQuestion[] {
  const candidates = [
    path.join(process.cwd(), "data-management/datasets/interview-questions/source/interviewBank.json"),
    path.join(process.cwd(), "data-management/datasets/interviewBank.json"),
  ];
  for (const p of candidates) {
    if (!fs.existsSync(p)) continue;
    try {
      const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.questions) ? parsed.questions : [];
      if (arr.length > 0) {
        return arr.map((item: Record<string, unknown>, idx: number) => ({
          id: Number(item.id ?? idx + 1),
          question: String(item.question ?? ""),
          role: String(item.role ?? "All Roles"),
          skill: item.skill ? String(item.skill) : null,
          category: String(item.category ?? "Behavioral"),
          difficulty: String(item.difficulty ?? "Medium"),
          kind: item.kind === "HR" ? "HR" : "Technical",
          tips: item.tips ? String(item.tips) : null,
          sampleAnswer: item.sampleAnswer ? String(item.sampleAnswer) : null,
        }));
      }
    } catch {
      /* fallback */
    }
  }
  return DEFAULT_BANK;
}

export function queryInterviewQuestions(opts: {
  category?: string | null;
  difficulty?: string | null;
  kind?: string | null;
  search?: string | null;
  page?: number;
  limit?: number;
  pageSize?: number;
} = {}) {
  let rows = loadInterviewBank();
  if (opts.category && opts.category !== "all" && opts.category !== "All") {
    const c = opts.category.toLowerCase();
    rows = rows.filter((r) => r.category.toLowerCase() === c);
  }
  if (opts.difficulty && opts.difficulty !== "all" && opts.difficulty !== "All") {
    const d = opts.difficulty.toLowerCase();
    rows = rows.filter((r) => r.difficulty.toLowerCase() === d);
  }
  if (opts.kind && opts.kind !== "all" && opts.kind !== "All") {
    const k = opts.kind.toLowerCase();
    rows = rows.filter((r) => r.kind.toLowerCase() === k);
  }
  if (opts.search?.trim()) {
    const q = opts.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.question.toLowerCase().includes(q) ||
        r.role.toLowerCase().includes(q) ||
        (r.skill || "").toLowerCase().includes(q),
    );
  }
  const page = Math.max(1, opts.page ?? 1);
  const limit = Math.min(500, Math.max(1, opts.pageSize ?? opts.limit ?? 20));
  const total = rows.length;
  const items = rows.slice((page - 1) * limit, page * limit);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}
