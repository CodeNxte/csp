const ALIASES: Record<string, string[]> = {
  javascript: ["JavaScript", "JS", "ECMAScript", "ES6"],
  typescript: ["TypeScript", "TS"],
  react: ["React", "ReactJS", "React.js"],
  nextjs: ["Next.js", "NextJS", "Next"],
  nodejs: ["Node.js", "NodeJS", "Node"],
  python: ["Python", "Python 3"],
  sql: ["SQL", "PostgreSQL", "MySQL", "Database"],
  dsa: ["Data Structures", "Algorithms", "DSA"],
};

export function resolveSkillAliases(skillName: string): string[] {
  const clean = skillName.trim();
  const key = clean.toLowerCase().replace(/[^a-z0-9]/g, "");
  const mapped = ALIASES[key] ?? [];
  return Array.from(new Set([clean, ...mapped]));
}
