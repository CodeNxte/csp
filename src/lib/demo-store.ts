import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { normKey } from "./normalization";

type AnyRow = Record<string, unknown>;

function readJson<T = AnyRow[]>(relPath: string, fallback: T): T {
  try {
    const abs = path.join(process.cwd(), relPath);
    if (!fs.existsSync(abs)) return fallback;
    return JSON.parse(fs.readFileSync(abs, "utf8")) as T;
  } catch {
    return fallback;
  }
}

function readAptitudeMcqSample(): AnyRow[] {
  const dir = path.join(process.cwd(), "data-management/datasets/aptitude-topics/source/AptitudeMCQ");
  const out: AnyRow[] = [];
  if (!fs.existsSync(dir)) return out;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).slice(0, 18);
  let id = 1;
  for (const file of files) {
    try {
      const items = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as AnyRow[];
      for (const item of items.slice(0, 10)) {
        out.push({
          id: id++,
          question: item.question || item.prompt || "Sample aptitude question",
          options: Array.isArray(item.options) ? item.options : ["A", "B", "C", "D"],
          correctAnswer: item.correctAnswer || item.answer || "A",
          explanation: item.explanation || "Step-by-step analytical breakdown.",
          category: item.category || "quantitative_aptitude",
          topic: item.topic || file.replace(/_/g, " ").replace(/\.json$/, ""),
          subtopic: item.subtopic || item.topic || "Core",
          difficulty: item.difficulty || "Medium",
          status: "active",
          created_at: new Date(),
        });
      }
    } catch {
      // skip malformed
    }
  }
  return out;
}

function readSkillQuestionsSample(): AnyRow[] {
  const dir = path.join(process.cwd(), "data-management/datasets/skill-test/source");
  const out: AnyRow[] = [];
  if (!fs.existsSync(dir)) return out;
  const priority = ["JavaScript.json", "React.json", "Node.js.json", "TypeScript.json", "SQL.json", "Python.json", "Git.json", "Next.js.json", "Docker.json", "System_Design.json"];
  const allFiles = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
  const chosen = [...new Set([...priority.filter((p) => allFiles.includes(p)), ...allFiles.slice(0, 12)])];
  let id = 1;
  for (const file of chosen) {
    try {
      const items = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as AnyRow[];
      const skillName = file.replace(/\.json$/, "").replace(/_/g, " ");
      for (const item of items.slice(0, 12)) {
        out.push({
          id: id++,
          skillName: String(item.skillName || skillName),
          question: item.question || `Question on ${skillName}`,
          options: Array.isArray(item.options) ? item.options : ["Option A", "Option B", "Option C", "Option D"],
          correctAnswer: item.correctAnswer || "Option A",
          explanation: item.explanation || `Core concept in ${skillName}.`,
          topic: item.topic || "Fundamentals",
          difficulty: item.difficulty || "Medium",
          status: "active",
          created_at: new Date(),
        });
      }
    } catch {
      // skip
    }
  }
  return out;
}

interface StoreState {
  tables: Record<string, AnyRow[]>;
  seq: Record<string, number>;
}

function createInitialState(): StoreState {
  const now = new Date();
  const demoPassHash = bcrypt.hashSync("Demo@1234", 10);
  const adminPassHash = bcrypt.hashSync("Admin@1234", 10);

  const rolesRaw = readJson<AnyRow[]>("data-management/datasets/roles-and-skills/source/IT_Roles.json", []);
  const roleCatalog: AnyRow[] = rolesRaw.map((r, i) => ({
    id: i + 1,
    title: r.title,
    category: r.category || "Software Development",
    description: r.description || "",
    status: r.status || "active",
    experienceLevel: r.experience_level || "Entry to Mid-Level",
    essentialSkills: (r.skillRequirements as AnyRow)?.mustHave || [],
    recommendedSkills: (r.skillRequirements as AnyRow)?.goodToHave || [],
    advancedSkills: (r.skillRequirements as AnyRow)?.bonusAdvanced || [],
    normalSkills: r.softSkills || [],
    coreTopics: r.coreTopics || [],
    tools: r.Tools || [],
    softSkills: r.softSkills || [],
    certifications: r.certifications || [],
    skillRequirements: r.skillRequirements || {},
    languages: [],
    frameworks: [],
    aptitudeTopics: [],
    created_at: now,
    updated_at: now,
  }));

  const skillsRaw = readJson<AnyRow[]>("data-management/datasets/skill-topics/source/skills.json", []);
  const skillCatalog: AnyRow[] = skillsRaw.slice(0, 120).map((s, i) => ({
    id: i + 1,
    name: String(s.name || s.skill || `Skill ${i + 1}`),
    category: String(s.category || "Engineering"),
    status: "active",
    relatedRoles: Array.isArray(s.relatedRoles) ? s.relatedRoles : [],
    dependsOn: Array.isArray(s.dependsOn) ? s.dependsOn : [],
    questionTarget: 30,
    generationPriority: 1,
    created_at: now,
    updated_at: now,
  }));

  const skillsList = ["JavaScript", "React", "TypeScript", "Node.js", "SQL", "Git", "Next.js", "Python", "Docker", "System Design"];
  const skillRows: AnyRow[] = skillsList.map((name, i) => ({
    id: i + 1,
    name,
    normalizedName: normKey(name),
    createdAt: now,
    updatedAt: now,
  }));

  const userSkills: AnyRow[] = [
    { id: 1, userId: 1, skillId: 1, skillName: "JavaScript", source: "manual", level: "Intermediate", verified: true, createdAt: now, updatedAt: now },
    { id: 2, userId: 1, skillId: 2, skillName: "React", source: "manual", level: "Intermediate", verified: true, createdAt: now, updatedAt: now },
    { id: 3, userId: 1, skillId: 3, skillName: "TypeScript", source: "manual", level: "Intermediate", verified: false, createdAt: now, updatedAt: now },
    { id: 4, userId: 1, skillId: 4, skillName: "Node.js", source: "manual", level: "Beginner", verified: false, createdAt: now, updatedAt: now },
    { id: 5, userId: 1, skillId: 5, skillName: "SQL", source: "manual", level: "Intermediate", verified: true, createdAt: now, updatedAt: now },
    { id: 6, userId: 1, skillId: 6, skillName: "Git", source: "manual", level: "Intermediate", verified: true, createdAt: now, updatedAt: now },
  ];

  const achievementsRaw = readJson<AnyRow[]>("data-management/datasets/achievements/source/achievements.json", []);
  const achievements: AnyRow[] = achievementsRaw.map((a, i) => ({
    id: i + 1,
    badgeId: a.badgeId,
    name: a.name,
    description: a.description,
    category: a.category || "onboarding",
    icon: a.icon || "Award",
    xpReward: Number(a.xpReward || 50),
    status: a.status || "active",
    created_at: now,
  }));

  const badgeUnlocks: AnyRow[] = [
    { id: 1, userId: 1, badgeId: "onboard-welcome", unlockedAt: new Date(Date.now() - 12 * 86400000) },
    { id: 2, userId: 1, badgeId: "role-locked-in", unlockedAt: new Date(Date.now() - 10 * 86400000) },
    { id: 3, userId: 1, badgeId: "first-resume-saved", unlockedAt: new Date(Date.now() - 7 * 86400000) },
    { id: 4, userId: 1, badgeId: "apt-first-test", unlockedAt: new Date(Date.now() - 4 * 86400000) },
    { id: 5, userId: 1, badgeId: "career-score-unlocked", unlockedAt: new Date(Date.now() - 2 * 86400000) },
  ];

  const dailyRaw = readJson<AnyRow[]>("data-management/datasets/daily-challenges/daily-challenges.json", []);
  const dailyChallenges: AnyRow[] = dailyRaw.map((d, i) => ({
    id: i + 1,
    day: Number(d.day || i + 1),
    title: d.title,
    type: d.type || "puzzle",
    topic: d.topic || "Logic",
    description: d.description || "",
    instructions: d.instructions || "",
    difficulty: d.difficulty || "Medium",
    questionSpec: d.questionSpec || {},
    xpReward: Number(d.xpReward || 100),
    status: d.status || "active",
    created_at: now,
  }));

  const vocabRaw = readJson<AnyRow[]>("data-management/datasets/examly-vocabularies/source/Vocabulary.json", []);
  const vocabularyWords: AnyRow[] = vocabRaw.slice(0, 150).map((v, i) => ({
    id: i + 1,
    word: v.word,
    meaning: v.meaning,
    example: v.example,
    tamilMeaning: v.tamilMeaning || "",
    synonyms: v.synonyms || "",
    antonyms: v.antonyms || "",
    difficulty: v.difficulty || "Medium",
    category: v.category || "Communication",
    pronunciation: v.pronunciation || "",
    status: v.status || "active",
    created_at: now,
  }));

  const speakingRaw = readJson<AnyRow[]>("data-management/datasets/speech-and-voice/source/SpeakingScenarios/Speaking_Mock.json", []);
  const speakingScenarios: AnyRow[] = speakingRaw.map((s, i) => ({
    id: i + 1,
    scenarioNo: s.scenarioNo,
    title: s.title,
    category: s.category,
    difficulty: s.difficulty,
    situation: s.situation,
    objective: s.objective,
    instructions: s.instructions || [],
    conversationGoal: s.conversationGoal || "",
    estimatedDuration: s.estimatedDuration || "2-5 minutes",
    timeLimit: Number(s.timeLimit || 300),
    sortOrder: Number(s.sortOrder || (i + 1) * 10),
    status: s.status || "active",
  }));

  const drillsRaw = readJson<AnyRow[]>("data-management/datasets/speech-and-voice/source/SpeedDrill/Speed_drill.json", []);
  const speedDrills: AnyRow[] = drillsRaw.slice(0, 80).map((d, i) => ({
    id: i + 1,
    phrase: d.phrase,
    title: d.title,
    category: d.category,
    difficulty: d.difficulty,
    focusSounds: d.focusSounds || [],
    tip: d.tip || "",
    timeLimitSec: Number(d.timeLimitSec || 30),
    sortOrder: Number(d.sortOrder || (i + 1) * 10),
    status: d.status || "active",
  }));

  const aptitudeTopicsRaw = readJson<AnyRow[]>("data-management/datasets/aptitude-topics/source/Aptitude_topics.json", []);
  const catDefs = [
    { id: 1, name: "quantitative_aptitude", label: "Quantitative Aptitude" },
    { id: 2, name: "logical_reasoning", label: "Logical Reasoning" },
    { id: 3, name: "verbal_ability", label: "Verbal Ability" },
  ];
  const aptitudeTopicCategories: AnyRow[] = catDefs.map((c) => ({ id: c.id, name: c.name, created_at: now }));
  const aptitudeTopics: AnyRow[] = [];
  const aptitudeTopicLevels: AnyRow[] = [];
  const seenTopics = new Map<string, number>();
  let tId = 1;
  let lId = 1;
  for (const item of aptitudeTopicsRaw) {
    const catName = String(item.category || "quantitative_aptitude");
    const cat = catDefs.find((c) => c.name === catName) || catDefs[0];
    const tName = String(item.topic || "General");
    const key = `${cat.id}:${tName.toLowerCase()}`;
    let topicId = seenTopics.get(key);
    if (!topicId) {
      topicId = tId++;
      seenTopics.set(key, topicId);
      aptitudeTopics.push({ id: topicId, categoryId: cat.id, name: tName, created_at: now });
    }
    aptitudeTopicLevels.push({
      id: lId++,
      topicId,
      level: String(item.level || "Basic"),
      subtopics: Array.isArray(item.subtopics) ? item.subtopics : [],
    });
  }

  const interviewBankRaw = readJson<AnyRow[]>("data-management/datasets/interview-questions/source/interviewBank.json", []);
  const interviewQuestions: AnyRow[] = [];
  let iqId = 1;
  for (const grp of interviewBankRaw) {
    const qs = Array.isArray(grp.questions) ? grp.questions : [];
    for (const q of qs) {
      interviewQuestions.push({
        id: iqId++,
        question: String(q),
        category: grp.category || "Behavioral",
        role: grp.role || "All Roles",
        difficulty: grp.difficulty || "Medium",
        kind: grp.kind || "HR",
        status: "active",
      });
    }
  }

  const users: AnyRow[] = [
    {
      id: 1,
      name: "Aarav Sharma",
      email: "demo@careersphere.ai",
      password: demoPassHash,
      username: "aarav_dev",
      role: "user",
      planId: "free",
      target_role: "Full Stack Developer",
      bio: "Computer science graduate building resilient TypeScript, React, and Node.js web systems.",
      linkedin_url: "https://linkedin.com/in/aarav-sharma-dev",
      github_url: "https://github.com/aarav-sharma-dev",
      location: "Bengaluru, India",
      profile_image: null,
      phone: "+91 98765 43210",
      education_status: "Final Year / Graduate",
      degree: "B.Tech Computer Science",
      college: "NIT Tiruchirappalli",
      graduation_year: 2026,
      verified: true,
      suspended: false,
      banned: false,
      xp: BigInt(1850),
      streak: 6,
      lastStreakAt: now,
      lastLoginAt: now,
      created_at: new Date(Date.now() - 28 * 86400000),
      updated_at: now,
    },
    {
      id: 2,
      name: "Platform Admin",
      email: "admin@careersphere.ai",
      password: adminPassHash,
      username: "cs_admin",
      role: "super_admin",
      planId: "pro_annual",
      target_role: "Full Stack Developer",
      verified: true,
      suspended: false,
      banned: false,
      xp: BigInt(5400),
      streak: 14,
      lastLoginAt: now,
      created_at: new Date(Date.now() - 90 * 86400000),
      updated_at: now,
    },
    {
      id: 3,
      name: "Priya Nair",
      email: "priya@example.com",
      password: demoPassHash,
      username: "priya_ml",
      role: "user",
      planId: "pro",
      target_role: "AI / ML Engineer",
      verified: true,
      suspended: false,
      banned: false,
      xp: BigInt(4620),
      streak: 19,
      created_at: new Date(Date.now() - 45 * 86400000),
      updated_at: now,
    },
    {
      id: 4,
      name: "Rohan Verma",
      email: "rohan@example.com",
      password: demoPassHash,
      username: "rohan_cloud",
      role: "user",
      planId: "pro",
      target_role: "Cloud Engineer",
      verified: true,
      suspended: false,
      banned: false,
      xp: BigInt(3980),
      streak: 15,
      created_at: new Date(Date.now() - 40 * 86400000),
      updated_at: now,
    },
    {
      id: 5,
      name: "Ananya Iyer",
      email: "ananya@example.com",
      password: demoPassHash,
      username: "ananya_fe",
      role: "user",
      planId: "starter",
      target_role: "Frontend Developer",
      verified: true,
      suspended: false,
      banned: false,
      xp: BigInt(3290),
      streak: 12,
      created_at: new Date(Date.now() - 35 * 86400000),
      updated_at: now,
    },
    {
      id: 6,
      name: "Karthik Raj",
      email: "karthik@example.com",
      password: demoPassHash,
      username: "karthik_be",
      role: "user",
      planId: "free",
      target_role: "Backend Developer",
      verified: true,
      suspended: false,
      banned: false,
      xp: BigInt(2410),
      streak: 9,
      created_at: new Date(Date.now() - 25 * 86400000),
      updated_at: now,
    },
    {
      id: 7,
      name: "Meera Krishnan",
      email: "meera@example.com",
      password: demoPassHash,
      username: "meera_data",
      role: "user",
      planId: "free",
      target_role: "Data Analyst",
      verified: true,
      suspended: false,
      banned: false,
      xp: BigInt(1560),
      streak: 5,
      created_at: new Date(Date.now() - 19 * 86400000),
      updated_at: now,
    },
  ];

  const userPerformances: AnyRow[] = [
    { id: 1, userId: 1, overallScore: 76, skillScore: 78, resumeScore: 81, atsScore: 81, voiceScore: 71, interviewScore: 72, communicationScore: 71, aptitudeScore: 74, consistencyScore: 84, highestConsistencyRate: 88, updatedAt: now },
    { id: 2, userId: 2, overallScore: 92, skillScore: 94, resumeScore: 90, atsScore: 90, voiceScore: 91, interviewScore: 91, communicationScore: 91, aptitudeScore: 89, consistencyScore: 96, highestConsistencyRate: 98, updatedAt: now },
    { id: 3, userId: 3, overallScore: 89, skillScore: 91, resumeScore: 88, atsScore: 88, voiceScore: 86, interviewScore: 86, communicationScore: 86, aptitudeScore: 87, consistencyScore: 93, highestConsistencyRate: 95, updatedAt: now },
    { id: 4, userId: 4, overallScore: 84, skillScore: 85, resumeScore: 82, atsScore: 82, voiceScore: 80, interviewScore: 80, communicationScore: 80, aptitudeScore: 86, consistencyScore: 89, highestConsistencyRate: 91, updatedAt: now },
    { id: 5, userId: 5, overallScore: 81, skillScore: 82, resumeScore: 84, atsScore: 84, voiceScore: 79, interviewScore: 79, communicationScore: 79, aptitudeScore: 77, consistencyScore: 86, highestConsistencyRate: 88, updatedAt: now },
    { id: 6, userId: 6, overallScore: 73, skillScore: 74, resumeScore: 72, atsScore: 72, voiceScore: 70, interviewScore: 70, communicationScore: 70, aptitudeScore: 75, consistencyScore: 78, highestConsistencyRate: 82, updatedAt: now },
    { id: 7, userId: 7, overallScore: 68, skillScore: 66, resumeScore: 71, atsScore: 71, voiceScore: 69, interviewScore: 69, communicationScore: 69, aptitudeScore: 68, consistencyScore: 74, highestConsistencyRate: 79, updatedAt: now },
  ];

  const userStatsHistory: AnyRow[] = [61, 64, 67, 70, 73, 76].map((score, i) => {
    const dt = new Date(Date.now() - (5 - i) * 7 * 86400000);
    return {
      id: i + 1,
      userId: 1,
      overallScore: score,
      skillScore: score + 2,
      atsScore: score + 4,
      communicationScore: score - 4,
      aptitudeScore: score - 1,
      oldConsistency: 80,
      newConsistency: 82 + i,
      oldXp: BigInt(1200 + i * 100),
      newXp: BigInt(1300 + i * 100),
      highestConsistencyRate: 88,
      updatedAt: dt,
      recordedAt: dt,
    };
  });

  const initialSkillRoadmaps: AnyRow[] = [
    {
      id: 1,
      userId: 1,
      targetRole: "Full Stack Developer",
      version: 1,
      generationSource: "profile",
      stageCode: "STG-01",
      stageNumber: 1,
      stageType: "BASELINE_PROFILE",
      selectedSkills: ["JavaScript", "React", "TypeScript", "Node.js", "SQL", "Git"],
      stageStatus: "IN_PROGRESS",
      isFinalExamUnlocked: false,
      isFinalExamCompleted: false,
      totalItems: 6,
      completedItems: 4,
      created_at: new Date(Date.now() - 14 * 86400000),
      updated_at: now,
    },
  ];

  const roadmapItems: AnyRow[] = [
    { id: 1, roadmapId: 1, skillName: "JavaScript", priority: "mustHave", status: "completed", currentScore: 84, maxScore: 30, bestMarks: 25, attempts: 2, orderIndex: 1 },
    { id: 2, roadmapId: 1, skillName: "React", priority: "mustHave", status: "completed", currentScore: 80, maxScore: 30, bestMarks: 24, attempts: 1, orderIndex: 2 },
    { id: 3, roadmapId: 1, skillName: "SQL", priority: "mustHave", status: "completed", currentScore: 77, maxScore: 30, bestMarks: 23, attempts: 1, orderIndex: 3 },
    { id: 4, roadmapId: 1, skillName: "Git", priority: "mustHave", status: "completed", currentScore: 90, maxScore: 30, bestMarks: 27, attempts: 1, orderIndex: 4 },
    { id: 5, roadmapId: 1, skillName: "Node.js", priority: "mustHave", status: "pending", currentScore: 0, maxScore: 30, bestMarks: 0, attempts: 0, orderIndex: 5 },
    { id: 6, roadmapId: 1, skillName: "TypeScript", priority: "goodToHave", status: "pending", currentScore: 0, maxScore: 30, bestMarks: 0, attempts: 0, orderIndex: 6 },
  ];

  const resumes: AnyRow[] = [
    {
      id: 1,
      userId: 1,
      title: "Aarav Sharma — Full Stack Developer Resume",
      template: "modern",
      atsScore: 81,
      shareToken: "demo-aarav-fsd",
      published: true,
      content: {
        fullName: "Aarav Sharma",
        title: "Full Stack Developer",
        email: "demo@careersphere.ai",
        phone: "+91 98765 43210",
        location: "Bengaluru, India",
        linkedin: "https://linkedin.com/in/aarav-sharma-dev",
        github: "https://github.com/aarav-sharma-dev",
        summary:
          "Full Stack Software Engineer experienced in React, Next.js, TypeScript, Node.js, and PostgreSQL. Built scalable REST APIs and reduced frontend bundle latency by 34% across production web modules.",
        skills: ["JavaScript", "TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "SQL", "Git", "Tailwind CSS"],
        experience: [
          {
            role: "Software Engineering Intern",
            company: "CloudScale Labs",
            period: "Jan 2026 – Jun 2026",
            highlights: [
              "Built Next.js dashboard views serving 1,200+ daily active student sessions with sub-180ms p95 API latency.",
              "Engineered PostgreSQL query indexing and pagination reducing report load time by 42%.",
            ],
          },
        ],
        education: [
          {
            degree: "B.Tech in Computer Science & Engineering",
            institution: "NIT Tiruchirappalli",
            year: "2026",
            score: "8.7 CGPA",
          },
        ],
        projects: [
          {
            name: "Real-Time Telemetry Queue",
            stack: "TypeScript, Node.js, PostgreSQL, WebSockets",
            summary: "Designed an event-driven job queue handling 500 concurrent worker tasks with dead-letter retries.",
          },
        ],
      },
      created_at: new Date(Date.now() - 10 * 86400000),
      updated_at: now,
    },
  ];

  const atsAnalyses: AnyRow[] = [
    {
      id: 1,
      userId: 1,
      resumeId: 1,
      fileName: "Aarav_Sharma_Resume.pdf",
      mode: "role_based",
      targetRole: "Full Stack Developer",
      overallScore: 81,
      keywordScore: 79,
      formattingScore: 88,
      impactScore: 76,
      matchedKeywords: ["JavaScript", "React", "TypeScript", "Node.js", "SQL", "Git", "Next.js"],
      missingKeywords: ["Docker", "Redis", "CI/CD", "GraphQL"],
      strengths: [
        "Quantified latency and performance metrics in engineering internship bullets.",
        "Clean single-column section hierarchy readable by ATS text extractors.",
        "Strong alignment across core frontend and relational database keywords.",
      ],
      improvements: [
        "Add containerization (Docker) and caching (Redis) keywords with project evidence.",
        "Include automated testing coverage metrics in your project highlights.",
      ],
      createdAt: new Date(Date.now() - 3 * 86400000),
    },
  ];

  const assessmentAttempts: AnyRow[] = [
    { id: 1, userId: 1, type: "aptitude", name: "Aptitude Practice: Mixed (50 Questions, Medium)", topic: "Quantitative Aptitude", difficulty: "medium", score: 74, accuracy: 74, questions: 50, correct: 37, wrong: 13, status: "completed", durationSec: 1620, created_at: new Date(Date.now() - 4 * 86400000) },
    { id: 2, userId: 1, type: "skill", name: "Skill Check: JavaScript", topic: "JavaScript", difficulty: "medium", score: 84, accuracy: 84, questions: 30, correct: 25, wrong: 5, status: "completed", durationSec: 840, created_at: new Date(Date.now() - 6 * 86400000) },
    { id: 3, userId: 1, type: "skill", name: "Skill Check: React", topic: "React", difficulty: "medium", score: 80, accuracy: 80, questions: 30, correct: 24, wrong: 6, status: "completed", durationSec: 910, created_at: new Date(Date.now() - 5 * 86400000) },
    { id: 4, userId: 1, type: "mock_interview", name: "Full Stack Developer Mock Panel", topic: "Full Stack Developer", difficulty: "medium", score: 72, accuracy: 72, questions: 10, correct: 7, wrong: 3, status: "completed", durationSec: 780, created_at: new Date(Date.now() - 2 * 86400000) },
  ];

  const referrals: AnyRow[] = [
    { id: 1, referrerId: 1, refereeId: null, code: "CS-AARAV26", status: "pending", rewardXp: 200, createdAt: new Date(Date.now() - 12 * 86400000), updatedAt: now },
    { id: 2, referrerId: 1, refereeId: 6, code: "CS-AARAV26", status: "completed", rewardXp: 200, createdAt: new Date(Date.now() - 9 * 86400000), updatedAt: new Date(Date.now() - 8 * 86400000) },
    { id: 3, referrerId: 1, refereeId: 7, code: "CS-AARAV26", status: "completed", rewardXp: 200, createdAt: new Date(Date.now() - 5 * 86400000), updatedAt: new Date(Date.now() - 4 * 86400000) },
  ];

  const notifications: AnyRow[] = [
    { id: 1, userId: 1, title: "CareerScore™ reached 76/100", message: "Your Resume ATS and JavaScript assessments boosted your readiness index by +5 points.", type: "score", read: false, createdAt: new Date(Date.now() - 3600000) },
    { id: 2, userId: 1, title: "Stage 1 Final Exam almost unlocked", message: "Complete Node.js and TypeScript 30-mark tests to unlock the 50-mark Final Exam.", type: "skill", read: false, createdAt: new Date(Date.now() - 18000000) },
    { id: 3, userId: 1, title: "+200 XP Referral Reward Credited", message: "Meera Krishnan joined using your code CS-AARAV26. You are 1 referral away from 1-Month Pro!", type: "referral", read: true, createdAt: new Date(Date.now() - 86400000 * 3) },
  ];

  const userActivities: AnyRow[] = [
    { id: 1, userId: 1, type: "mock_interview", detail: "Completed Full Stack Developer Mock Interview (72%)", module: "Interview Studio", status: "success", created_at: new Date(Date.now() - 2 * 86400000) },
    { id: 2, userId: 1, type: "ats_scan", detail: "Ran Role-Based ATS Scan — 81% Match", module: "ATS Scanner", status: "success", created_at: new Date(Date.now() - 3 * 86400000) },
    { id: 3, userId: 1, type: "aptitude", detail: "Finished Mixed Aptitude Sprint (37/50 correct)", module: "Aptitude", status: "success", created_at: new Date(Date.now() - 4 * 86400000) },
    { id: 4, userId: 1, type: "skill_test", detail: "Passed React 30-Mark Skill Check (80%)", module: "Skill Engine", status: "success", created_at: new Date(Date.now() - 5 * 86400000) },
  ];

  const mockInterviews: AnyRow[] = [
    {
      id: 1,
      userId: 1,
      role: "Full Stack Developer",
      difficulty: "Medium",
      status: "completed",
      overallScore: 74,
      technicalScore: 76,
      communicationScore: 72,
      confidenceScore: 74,
      durationSec: 780,
      summary: "Solid explanation of React hooks and SQL indexing; expand STAR metrics around conflict resolution.",
      createdAt: new Date(Date.now() - 2 * 86400000),
    },
  ];

  const voiceSessions: AnyRow[] = [
    {
      id: 1,
      userId: 1,
      mode: "speaking_mock",
      title: "Introduce Yourself to Someone New",
      durationSec: 165,
      wpm: 132,
      clarityScore: 78,
      fluencyScore: 74,
      overallScore: 76,
      transcript: "Hi, I am Aarav, a computer science graduate focused on full-stack TypeScript development...",
      createdAt: new Date(Date.now() - 3 * 86400000),
    },
  ];

  const contentHistory: AnyRow[] = [
    {
      id: 1,
      userId: 1,
      type: "mentor_chat",
      input: { message: "How should I close my Docker and Redis skill gaps before placement interviews?" },
      output:
        "Focus on two concrete deliverables this week: (1) wrap your Node.js + PostgreSQL project in a multi-service Docker Compose setup, and (2) add Redis read-through caching to one hot endpoint and benchmark latency before/after. Then run the Node.js Skill Engine test to unlock your Stage 1 Final Exam.",
      created_at: new Date(Date.now() - 86400000),
    },
  ];

  const tables: Record<string, AnyRow[]> = {
    user: users,
    careerTarget: [{ id: 1, userId: 1, targetRole: "Full Stack Developer", skills: skillsList.slice(0, 6), alternativeRoles: ["Frontend Developer", "Backend Developer"], careerLevel: "Entry Level", createdAt: now, updatedAt: now }],
    skill: skillRows,
    userSkill: userSkills,
    skillCatalog,
    roleCatalog,
    initialSkillRoadmap: initialSkillRoadmaps,
    roadmapItem: roadmapItems,
    targetRoleTopicProgress: [],
    assessmentAttempt: assessmentAttempts,
    aptitudeQuestion: readAptitudeMcqSample(),
    aptitudeTopicCategory: aptitudeTopicCategories,
    aptitudeTopic: aptitudeTopics,
    aptitudeTopicLevel: aptitudeTopicLevels,
    aptitudeProgress: [],
    skillQuestion: readSkillQuestionsSample(),
    skillTestSession: [],
    resume: resumes,
    resumeSnapshot: [],
    atsAnalysis: atsAnalyses,
    resumeSkillAnalysis: [],
    mockInterview: mockInterviews,
    resumeInterview: [],
    interviewQuestion: interviewQuestions,
    voiceSession: voiceSessions,
    vocabularyWord: vocabularyWords,
    vocabularyProgress: [],
    speedDrill: speedDrills,
    speakingScenario: speakingScenarios,
    dailyChallenge: dailyChallenges,
    challengeAttempt: [],
    challengeSubmission: [],
    achievement: achievements,
    badgeUnlock: badgeUnlocks,
    userPerformance: userPerformances,
    userStatsHistory,
    userActivity: userActivities,
    xpEvent: [],
    notification: notifications,
    referral: referrals,
    payment: [],
    subscription: [],
    invoice: [],
    contentHistory,
    mentorEscalation: [],
    auditLog: [],
    bannedUser: [],
    registrationSession: [],
    otpVerification: [],
    passwordReset: [],
    refreshToken: [],
    emailDelivery: [],
    emailTemplate: [],
    notificationTemplate: [],
    appConfig: [],
    aiRequestTrace: [],
    questionGenJob: [],
    schedulerRun: [],
    resumeTemplateRegistry: [],
    resumeTemplateVersion: [],
    learningRoadmap: [],
    learningRoadmapItem: [],
    roadmap: [],
    skillGapAnalysis: [],
    billingWebhookEvent: [],
  };

  const seq: Record<string, number> = {};
  for (const [k, rows] of Object.entries(tables)) {
    seq[k] = rows.reduce((m, r) => Math.max(m, Number(r.id || 0)), 0) + 1;
  }

  return { tables, seq };
}

function getState(): StoreState {
  const g = globalThis as unknown as { __csDemoStore?: StoreState };
  if (!g.__csDemoStore) {
    g.__csDemoStore = createInitialState();
  }
  return g.__csDemoStore;
}

function matchesCond(val: unknown, cond: unknown): boolean {
  if (cond === undefined) return true;
  if (cond === null || typeof cond !== "object" || cond instanceof Date || Array.isArray(cond)) {
    if (typeof val === "bigint" && typeof cond === "number") return Number(val) === cond;
    return val === cond;
  }
  const c = cond as AnyRow;
  const modeInsensitive = c.mode === "insensitive";
  if ("equals" in c) {
    if (modeInsensitive && typeof val === "string" && typeof c.equals === "string") {
      return val.toLowerCase() === c.equals.toLowerCase();
    }
    return val === c.equals;
  }
  if ("contains" in c && typeof val === "string" && typeof c.contains === "string") {
    return modeInsensitive
      ? val.toLowerCase().includes(c.contains.toLowerCase())
      : val.includes(c.contains);
  }
  if ("in" in c && Array.isArray(c.in)) {
    return c.in.includes(val);
  }
  if ("notIn" in c && Array.isArray(c.notIn)) {
    return !c.notIn.includes(val);
  }
  if ("not" in c) {
    return !matchesCond(val, c.not);
  }
  if ("gte" in c || "gt" in c || "lte" in c || "lt" in c) {
    const numVal = val instanceof Date ? val.getTime() : Number(val);
    if ("gte" in c) {
      const cmp = c.gte instanceof Date ? c.gte.getTime() : Number(c.gte);
      if (!(numVal >= cmp)) return false;
    }
    if ("gt" in c) {
      const cmp = c.gt instanceof Date ? c.gt.getTime() : Number(c.gt);
      if (!(numVal > cmp)) return false;
    }
    if ("lte" in c) {
      const cmp = c.lte instanceof Date ? c.lte.getTime() : Number(c.lte);
      if (!(numVal <= cmp)) return false;
    }
    if ("lt" in c) {
      const cmp = c.lt instanceof Date ? c.lt.getTime() : Number(c.lt);
      if (!(numVal < cmp)) return false;
    }
    return true;
  }
  return true;
}

function matchesWhere(row: AnyRow, where: AnyRow | undefined): boolean {
  if (!where) return true;
  for (const [k, v] of Object.entries(where)) {
    if (k === "AND" && Array.isArray(v)) {
      if (!v.every((sub) => matchesWhere(row, sub as AnyRow))) return false;
      continue;
    }
    if (k === "OR" && Array.isArray(v)) {
      if (!v.some((sub) => matchesWhere(row, sub as AnyRow))) return false;
      continue;
    }
    if (k === "NOT") {
      if (matchesWhere(row, v as AnyRow)) return false;
      continue;
    }
    if (k.includes("_") && !(k in row) && v && typeof v === "object") {
      if (!matchesWhere(row, v as AnyRow)) return false;
      continue;
    }
    if (!matchesCond(row[k], v)) return false;
  }
  return true;
}

function hydrateIncludes(table: string, row: AnyRow, include: AnyRow | undefined, state: StoreState): AnyRow {
  const out: AnyRow = { ...row };
  if (!include) return out;
  if (table === "user") {
    if (include.userSkills) {
      out.userSkills = (state.tables.userSkill || [])
        .filter((us) => us.userId === row.id)
        .map((us) => ({
          ...us,
          skill: (state.tables.skill || []).find((s) => s.id === us.skillId) || { id: us.skillId, name: us.skillName },
        }));
    }
    if (include.careerTarget) {
      out.careerTarget = (state.tables.careerTarget || []).find((ct) => ct.userId === row.id) || null;
    }
    if (include.performances) {
      out.performances = (state.tables.userPerformance || []).find((p) => p.userId === row.id) || null;
    }
  } else if (table === "referral") {
    if (include.referee && row.refereeId) {
      out.referee = (state.tables.user || []).find((u) => u.id === row.refereeId) || null;
    }
    if (include.referrer && row.referrerId) {
      out.referrer = (state.tables.user || []).find((u) => u.id === row.referrerId) || null;
    }
  } else if (table === "aptitudeTopicCategory" && include.topics) {
    out.topics = (state.tables.aptitudeTopic || [])
      .filter((t) => t.categoryId === row.id)
      .map((t) => ({
        ...t,
        levels: (state.tables.aptitudeTopicLevel || []).filter((l) => l.topicId === t.id),
      }));
  } else if (table === "initialSkillRoadmap" && include.items) {
    out.items = (state.tables.roadmapItem || []).filter((i) => i.roadmapId === row.id);
  } else if (table === "userPerformance" && include.user) {
    out.user = (state.tables.user || []).find((u) => u.id === row.userId) || null;
  } else if (table === "badgeUnlock" && include.badge) {
    out.badge = (state.tables.achievement || []).find((a) => a.badgeId === row.badgeId) || null;
  } else if (table === "mentorEscalation") {
    if (include.user) out.user = (state.tables.user || []).find((u) => u.id === row.userId) || { id: row.userId, name: "Candidate", email: "" };
    if (include.assignedAdmin && row.assignedTo) out.assignedAdmin = (state.tables.user || []).find((u) => u.id === row.assignedTo) || null;
  } else if (table === "bannedUser") {
    if (include.bannedByAdmin && row.bannedBy) out.bannedByAdmin = (state.tables.user || []).find((u) => u.id === row.bannedBy) || null;
    if (include.unbannedByAdmin && row.unbannedBy) out.unbannedByAdmin = (state.tables.user || []).find((u) => u.id === row.unbannedBy) || null;
  }
  return out;
}

function projectRow(row: AnyRow, select: AnyRow | undefined): AnyRow {
  if (!select) return row;
  const out: AnyRow = {};
  for (const [k, v] of Object.entries(select)) {
    if (v) out[k] = row[k];
  }
  return out;
}

function sortRows(rows: AnyRow[], orderBy: unknown): AnyRow[] {
  if (!orderBy) return rows;
  const specs = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...rows].sort((a, b) => {
    for (const spec of specs) {
      for (const [field, dir] of Object.entries(spec as AnyRow)) {
        const av = a[field];
        const bv = b[field];
        const an = av instanceof Date ? av.getTime() : typeof av === "bigint" ? Number(av) : av;
        const bn = bv instanceof Date ? bv.getTime() : typeof bv === "bigint" ? Number(bv) : bv;
        if (an === bn) continue;
        const cmp = String(an ?? "").localeCompare(String(bn ?? ""), undefined, { numeric: true });
        return dir === "desc" ? -cmp : cmp;
      }
    }
    return 0;
  });
}

function makeDelegate(table: string) {
  return {
    async findMany(args: AnyRow = {}) {
      const state = getState();
      let rows = (state.tables[table] || []).filter((r) => matchesWhere(r, args.where as AnyRow));
      rows = sortRows(rows, args.orderBy);
      const skip = Number(args.skip || 0);
      const take = args.take !== undefined ? Number(args.take) : undefined;
      if (skip > 0) rows = rows.slice(skip);
      if (take !== undefined) rows = rows.slice(0, take);
      return rows.map((r) => {
        const hydrated = hydrateIncludes(table, r, args.include as AnyRow, state);
        return args.select ? projectRow(hydrated, args.select as AnyRow) : hydrated;
      });
    },
    async findFirst(args: AnyRow = {}) {
      const list = await this.findMany({ ...args, take: 1 });
      return list[0] || null;
    },
    async findUnique(args: AnyRow = {}) {
      return this.findFirst(args);
    },
    async count(args: AnyRow = {}) {
      const state = getState();
      return (state.tables[table] || []).filter((r) => matchesWhere(r, args.where as AnyRow)).length;
    },
    async create(args: AnyRow = {}) {
      const state = getState();
      if (!state.tables[table]) state.tables[table] = [];
      const id = state.seq[table] || 1;
      state.seq[table] = id + 1;
      const now = new Date();
      const row: AnyRow = {
        id,
        created_at: now,
        createdAt: now,
        updated_at: now,
        updatedAt: now,
        ...(args.data as AnyRow),
      };
      state.tables[table].push(row);
      const hydrated = hydrateIncludes(table, row, args.include as AnyRow, state);
      return args.select ? projectRow(hydrated, args.select as AnyRow) : hydrated;
    },
    async createMany(args: AnyRow = {}) {
      const items = Array.isArray(args.data) ? (args.data as AnyRow[]) : [];
      for (const item of items) {
        await this.create({ data: item });
      }
      return { count: items.length };
    },
    async update(args: AnyRow = {}) {
      const state = getState();
      const rows = state.tables[table] || [];
      const idx = rows.findIndex((r) => matchesWhere(r, args.where as AnyRow));
      if (idx === -1) throw Object.assign(new Error("Record not found"), { code: "P2025" });
      const data = args.data as AnyRow;
      const next = { ...rows[idx], updated_at: new Date(), updatedAt: new Date() };
      for (const [k, v] of Object.entries(data)) {
        if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date)) {
          const op = v as AnyRow;
          if ("increment" in op) {
            const cur = next[k];
            next[k] = typeof cur === "bigint" ? cur + BigInt(Number(op.increment)) : Number(cur || 0) + Number(op.increment);
            continue;
          }
          if ("decrement" in op) {
            const cur = next[k];
            next[k] = typeof cur === "bigint" ? cur - BigInt(Number(op.decrement)) : Number(cur || 0) - Number(op.decrement);
            continue;
          }
        }
        next[k] = v;
      }
      rows[idx] = next;
      const hydrated = hydrateIncludes(table, next, args.include as AnyRow, state);
      return args.select ? projectRow(hydrated, args.select as AnyRow) : hydrated;
    },
    async updateMany(args: AnyRow = {}) {
      const state = getState();
      const rows = state.tables[table] || [];
      let count = 0;
      for (let i = 0; i < rows.length; i++) {
        if (matchesWhere(rows[i], args.where as AnyRow)) {
          rows[i] = { ...rows[i], ...(args.data as AnyRow), updated_at: new Date(), updatedAt: new Date() };
          count++;
        }
      }
      return { count };
    },
    async upsert(args: AnyRow = {}) {
      const existing = await this.findFirst({ where: args.where });
      if (existing) {
        return this.update({ where: { id: existing.id }, data: args.update, include: args.include });
      }
      return this.create({ data: args.create, include: args.include });
    },
    async delete(args: AnyRow = {}) {
      const state = getState();
      const rows = state.tables[table] || [];
      const idx = rows.findIndex((r) => matchesWhere(r, args.where as AnyRow));
      if (idx === -1) throw Object.assign(new Error("Record not found"), { code: "P2025" });
      const [removed] = rows.splice(idx, 1);
      return removed;
    },
    async deleteMany(args: AnyRow = {}) {
      const state = getState();
      const rows = state.tables[table] || [];
      const before = rows.length;
      state.tables[table] = rows.filter((r) => !matchesWhere(r, args.where as AnyRow));
      return { count: before - state.tables[table].length };
    },
    async aggregate(args: AnyRow = {}) {
      const state = getState();
      const rows = (state.tables[table] || []).filter((r) => matchesWhere(r, args.where as AnyRow));
      const res: AnyRow = { _count: rows.length };
      if (args._avg && typeof args._avg === "object") {
        const avgOut: AnyRow = {};
        for (const k of Object.keys(args._avg as AnyRow)) {
          const vals = rows.map((r) => Number(r[k])).filter((n) => Number.isFinite(n));
          avgOut[k] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        }
        res._avg = avgOut;
      }
      if (args._sum && typeof args._sum === "object") {
        const sumOut: AnyRow = {};
        for (const k of Object.keys(args._sum as AnyRow)) {
          const vals = rows.map((r) => Number(r[k])).filter((n) => Number.isFinite(n));
          sumOut[k] = vals.reduce((a, b) => a + b, 0);
        }
        res._sum = sumOut;
      }
      return res;
    },
    async groupBy(args: AnyRow = {}) {
      const state = getState();
      const rows = (state.tables[table] || []).filter((r) => matchesWhere(r, args.where as AnyRow));
      const byFields = Array.isArray(args.by) ? (args.by as string[]) : [];
      const groups = new Map<string, { keys: AnyRow; count: number }>();
      for (const r of rows) {
        const keys: AnyRow = {};
        for (const f of byFields) keys[f] = r[f] ?? null;
        const gk = JSON.stringify(keys);
        const cur = groups.get(gk) || { keys, count: 0 };
        cur.count += 1;
        groups.set(gk, cur);
      }
      let out = Array.from(groups.values()).map((g) => ({
        ...g.keys,
        _count: args._count && typeof args._count === "object"
          ? { _all: g.count, ...Object.fromEntries(byFields.map((f) => [f, g.count])) }
          : g.count,
      }));
      if (args.orderBy && typeof args.orderBy === "object" && "_count" in (args.orderBy as AnyRow)) {
        out.sort((a, b) => {
          const ca = typeof a._count === "number" ? a._count : Number(a._count?._all || 0);
          const cb = typeof b._count === "number" ? b._count : Number(b._count?._all || 0);
          return cb - ca;
        });
      }
      const take = args.take !== undefined ? Number(args.take) : undefined;
      if (take !== undefined) out = out.slice(0, take);
      return out;
    },
  };
}

export function createDemoPrismaClient() {
  const client: AnyRow = {
    async $transaction(fnOrOps: unknown) {
      if (typeof fnOrOps === "function") {
        return (fnOrOps as (tx: AnyRow) => Promise<unknown>)(client);
      }
      if (Array.isArray(fnOrOps)) {
        return Promise.all(fnOrOps);
      }
      return null;
    },
    async $queryRaw() {
      return [];
    },
    async $queryRawUnsafe() {
      return [];
    },
    async $executeRaw() {
      return 0;
    },
    async $executeRawUnsafe() {
      return 0;
    },
    async $connect() {},
    async $disconnect() {},
  };

  return new Proxy(client, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return makeDelegate(prop);
    },
  });
}

export function getDemoStoreState() {
  return getState();
}
