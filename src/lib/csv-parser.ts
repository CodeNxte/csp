/**
 * Enterprise Zero-Dependency RFC-4180 Compliant CSV & JSON Parser
 * Robustly parses CSV text, normalizes column names, auto-combines composite
 * fields (like Aptitude optionA..D -> options[]), and generates starter CSV templates.
 */

export interface ParseResult {
  data: Record<string, unknown>[];
  headers: string[];
  totalRows: number;
}

/**
 * Parses raw CSV text into array of rows using RFC-4180 rules
 * Handles:
 * - Quoted fields with commas: "Hello, World"
 * - Quoted fields with quotes: "He said ""Hello"""
 * - Quoted fields with newlines
 */
export function parseCsvRaw(csvText: string): string[][] {
  const clean = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;
  let i = 0;

  while (i < clean.length) {
    const char = clean[i];
    const nextChar = clean[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i += 2;
        continue;
      } else if (char === '"') {
        inQuotes = false;
        i++;
        continue;
      } else {
        currentField += char;
        i++;
        continue;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
        i++;
        continue;
      } else if (char === ",") {
        currentRow.push(currentField.trim());
        currentField = "";
        i++;
        continue;
      } else if (char === "\n") {
        currentRow.push(currentField.trim());
        // Only push non-empty rows
        if (currentRow.some((f) => f.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = "";
        i++;
        continue;
      } else {
        currentField += char;
        i++;
        continue;
      }
    }
  }

  // Push final field/row if any
  currentRow.push(currentField.trim());
  if (currentRow.some((f) => f.length > 0)) {
    rows.push(currentRow);
  }

  return rows;
}

/** Column aliases to normalize CSV headers to standard schema fields */
const HEADER_ALIASES: Record<string, string> = {
  // Aptitude
  ques: "question",
  q: "question",
  opt_a: "optionA",
  opta: "optionA",
  "option a": "optionA",
  opt_b: "optionB",
  optb: "optionB",
  "option b": "optionB",
  opt_c: "optionC",
  optc: "optionC",
  "option c": "optionC",
  opt_d: "optionD",
  optd: "optionD",
  "option d": "optionD",
  answer: "correctAnswer",
  ans: "correctAnswer",
  correct_answer: "correctAnswer",
  sub_topic: "subtopic",
  sub_topics: "subtopics",
  expl: "explanation",
  diff: "difficulty",
  cat: "category",

  // Vocabulary
  def: "meaning",
  definition: "meaning",
  tamil: "tamilMeaning",
  tamil_meaning: "tamilMeaning",
  pron: "pronunciation",
  ex: "example",

  // Speed Drill
  text: "phrase",
  drill: "phrase",
  time_limit: "timeLimitSec",
  time_limit_sec: "timeLimitSec",
  time: "timeLimitSec",
  sounds: "focusSounds",
  focus_sounds: "focusSounds",
  sort_order: "sortOrder",

  // Role Blueprint (3 strict categories)
  must_have: "mustHave",
  musthave: "mustHave",
  "must have": "mustHave",
  essential_skills: "mustHave",
  essentialskills: "mustHave",
  good_to_have: "goodToHave",
  goodtohave: "goodToHave",
  "good to have": "goodToHave",
  recommended_skills: "goodToHave",
  recommendedskills: "goodToHave",
  core_topics: "coreTopics",
  coretopics: "coreTopics",
  "core topics": "coreTopics",
};

/** Normalizes a raw CSV header name */
export function normalizeHeader(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (HEADER_ALIASES[cleaned]) return HEADER_ALIASES[cleaned];
  // CamelCase normalization: foo_bar -> fooBar
  return raw
    .trim()
    .replace(/[_\s-]+([a-zA-Z])/g, (_, letter) => letter.toUpperCase())
    .replace(/^[A-Z]/, (first) => first.toLowerCase());
}

/**
 * Parses CSV text to an array of objects, automatically combining
 * separate option columns (optionA..D) into `options: []` for Aptitude/Skill tests.
 */
export function parseCsvToObjects(csvText: string, collectionKey?: string): Record<string, unknown>[] {
  const rawRows = parseCsvRaw(csvText);
  if (rawRows.length < 2) return [];

  const rawHeaders = rawRows[0];
  const headers = rawHeaders.map(normalizeHeader);
  const dataRows = rawRows.slice(1);

  return dataRows.map((row) => {
    const obj: Record<string, unknown> = {};
    const optionsCollector: string[] = [];

    row.forEach((cell, idx) => {
      const header = headers[idx];
      if (!header) return;

      // Handle split option columns for Aptitude / Skill Questions
      if (["optionA", "optionB", "optionC", "optionD", "optionE", "optionF"].includes(header)) {
        if (cell) optionsCollector.push(cell);
      } else {
        obj[header] = cell;
      }
    });

    // If options were collected from optionA..D columns
    if (optionsCollector.length > 0 && !obj.options) {
      obj.options = optionsCollector;
    } else if (typeof obj.options === "string") {
      // If options was a pipe or semicolon delimited column
      obj.options = (obj.options as string).split(/[;|]/).map((s) => s.trim()).filter(Boolean);
    }

    // For AptitudeTopics, parse subtopics string to array
    if (collectionKey === "aptitudeTopics" || obj.subtopics) {
      if (typeof obj.subtopics === "string") {
        obj.subtopics = (obj.subtopics as string).split(/[;,|]/).map((s) => s.trim()).filter(Boolean);
      }
    }

    // For SpeedDrills, parse focusSounds string to array
    if (collectionKey === "speedDrills" || obj.focusSounds) {
      if (typeof obj.focusSounds === "string") {
        obj.focusSounds = (obj.focusSounds as string).split(/[,;|]/).map((s) => s.trim()).filter(Boolean);
      }
    }

    return obj;
  });
}

/**
 * Automatically detects whether text is JSON or CSV and parses it.
 */
export function parseJsonOrCsv(rawText: string, collectionKey?: string): Record<string, unknown>[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
      if (typeof parsed === "object" && parsed !== null) return [parsed];
      throw new Error("JSON must be an array of records");
    } catch (e) {
      // If JSON parse fails, attempt fallback to CSV
      if (!trimmed.includes(",")) {
        throw new Error(`Invalid JSON: ${(e as Error).message}`);
      }
    }
  }

  return parseCsvToObjects(rawText, collectionKey);
}

/**
 * Starter CSV Templates for one-click download & copy in Admin Panel
 */
export const STARTER_CSV_TEMPLATES: Record<string, string> = {
  aptitude: `question,optionA,optionB,optionC,optionD,correctAnswer,explanation,topic,subtopic,level,difficulty,category,status
"A train running at the speed of 60 km/hr crosses a pole in 9 seconds. What is the length of the train?","120 metres","150 metres","180 metres","324 metres","150 metres","Speed = 60 * (5/18) = 50/3 m/sec. Length = (50/3) * 9 = 150 m.","Speed & Distance","Trains","Basic","Easy","Quantitative","active"
"If in a certain code, LUTE is written as MUTE and FATE is written as GATE, then how will BLUE be written?","CLUE","GLUE","FLUE","SLUE","CLUE","The first letter is moved one step forward while others remain the same.","Coding Decoding","Letter Coding","Basic","Easy","Logical","active"`,

  aptitudeTopics: `category,topic,level,subtopics
"Quantitative","Percentages","Basic","Fraction to Percentage; Percentage Change; Price-Consumption"
"Logical","Seating Arrangement","Basic","Linear Arrangement; Circular Facing Inward; Circular Facing Outward"
"Verbal","Sentence Correction","Intermediate","Subject Verb Agreement; Modifiers; Parallelism"`,

  vocabulary: `word,meaning,example,pronunciation,tamilMeaning,difficulty,category,status
"Aberration","A departure from what is normal, usual, or expected","They considered the outburst to be a temporary aberration.","ˌæb.əˈreɪ.ʃən","வழக்கத்திற்கு மாறான நிகழ்வு","Medium","General","active"
"Benevolent","Well meaning and kindly","A benevolent donor contributed to the library fund.","bəˈnev.əl.ənt","கருணையுள்ள","Easy","General","active"
"Capitulate","Cease to resist an opponent or an unwelcome demand","The team refused to capitulate despite the steep odds.","kəˈpɪtʃ.ə.leɪt","சரணடை","Hard","General","active"`,

  speedDrills: `phrase,title,category,difficulty,focusSounds,tip,timeLimitSec,sortOrder,status
"Peter Piper picked a peck of pickled peppers.","Peter Piper","Pronunciation","Medium","p, k","Focus on crisp plosive 'p' sounds without puffing into the microphone.",30,1,"active"
"How much wood would a woodchuck chuck if a woodchuck could chuck wood?","Woodchuck","General","Easy","w, ch","Keep the 'w' smooth and round your lips.",25,2,"active"
"Our quarterly projections demonstrate significant scalable synergy across regional enterprise pipelines.","Executive Briefing","Business","Hard","s, sh, j","Maintain confident, steady pacing without slurring corporate terms.",40,3,"active"`,

  roles: `title,category,description,mustHave,goodToHave,coreTopics,status
"Frontend Engineer","Engineering","Builds responsive and accessible web interfaces.","JavaScript; React; TypeScript; HTML/CSS","Next.js; Tailwind CSS; Redux; GraphQL","Web Performance; State Management; Accessibility","active"
"Backend Engineer","Engineering","Designs distributed server systems and data pipelines.","Node.js; Python; PostgreSQL; REST APIs","Redis; Docker; Kafka; AWS","System Design; Database Indexing; Security","active"`,
};

/**
 * Starter JSON Templates
 */
export const STARTER_JSON_TEMPLATES: Record<string, string> = {
  aptitude: JSON.stringify(
    [
      {
        question: "A train running at the speed of 60 km/hr crosses a pole in 9 seconds. What is the length of the train?",
        options: ["120 metres", "150 metres", "180 metres", "324 metres"],
        correctAnswer: "150 metres",
        explanation: "Speed = 60 * (5/18) = 50/3 m/sec. Length = (50/3) * 9 = 150 m.",
        topic: "Speed & Distance",
        subtopic: "Trains",
        level: "Basic",
        difficulty: "Easy",
        category: "Quantitative",
        status: "active",
      },
      {
        question: "If in a certain code, LUTE is written as MUTE and FATE is written as GATE, then how will BLUE be written?",
        options: ["CLUE", "GLUE", "FLUE", "SLUE"],
        correctAnswer: "CLUE",
        explanation: "The first letter is moved one step forward while others remain the same.",
        topic: "Coding Decoding",
        subtopic: "Letter Coding",
        level: "Basic",
        difficulty: "Easy",
        category: "Logical",
        status: "active",
      },
    ],
    null,
    2
  ),

  aptitudeTopics: JSON.stringify(
    [
      {
        category: "Quantitative",
        topic: "Percentages",
        level: "Basic",
        subtopics: ["Fraction to Percentage", "Percentage Change", "Price-Consumption"],
      },
      {
        category: "Logical",
        topic: "Seating Arrangement",
        level: "Basic",
        subtopics: ["Linear Arrangement", "Circular Facing Inward", "Circular Facing Outward"],
      },
    ],
    null,
    2
  ),

  vocabulary: JSON.stringify(
    [
      {
        word: "Aberration",
        meaning: "A departure from what is normal, usual, or expected",
        example: "They considered the outburst to be a temporary aberration.",
        pronunciation: "ˌæb.əˈreɪ.ʃən",
        tamilMeaning: "வழக்கத்திற்கு மாறான நிகழ்வு",
        difficulty: "Medium",
        category: "General",
        status: "active",
      },
      {
        word: "Benevolent",
        meaning: "Well meaning and kindly",
        example: "A benevolent donor contributed to the library fund.",
        pronunciation: "bəˈnev.əl.ənt",
        tamilMeaning: "கருணையுள்ள",
        difficulty: "Easy",
        category: "General",
        status: "active",
      },
    ],
    null,
    2
  ),

  speedDrills: JSON.stringify(
    [
      {
        phrase: "Peter Piper picked a peck of pickled peppers.",
        title: "Peter Piper",
        category: "Pronunciation",
        difficulty: "Medium",
        focusSounds: ["p", "k"],
        tip: "Focus on crisp plosive 'p' sounds.",
        timeLimitSec: 30,
        sortOrder: 1,
        status: "active",
      },
      {
        phrase: "Our quarterly projections demonstrate significant scalable synergy across regional enterprise pipelines.",
        title: "Executive Briefing",
        category: "Business",
        difficulty: "Hard",
        focusSounds: ["s", "sh", "j"],
        tip: "Maintain confident, steady pacing without slurring.",
        timeLimitSec: 40,
        sortOrder: 2,
        status: "active",
      },
    ],
    null,
    2
  ),

  roles: JSON.stringify(
    [
      {
        title: "Frontend Engineer",
        category: "Engineering",
        description: "Builds responsive and accessible web interfaces.",
        mustHave: ["JavaScript", "React", "TypeScript", "HTML/CSS"],
        goodToHave: ["Next.js", "Tailwind CSS", "Redux", "GraphQL"],
        coreTopics: ["Web Performance", "State Management", "Accessibility"],
        status: "active",
      },
      {
        title: "Backend Engineer",
        category: "Engineering",
        description: "Designs distributed server systems and data pipelines.",
        mustHave: ["Node.js", "Python", "PostgreSQL", "REST APIs"],
        goodToHave: ["Redis", "Docker", "Kafka", "AWS"],
        coreTopics: ["System Design", "Database Indexing", "Security"],
        status: "active",
      },
    ],
    null,
    2
  ),
};
