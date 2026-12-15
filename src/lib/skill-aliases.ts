/**
 * Pure skill alias and normalization registry.
 * Free of database dependencies and server-only markers so both server routes
 * and client/test consumers can resolve canonical technology names and variants.
 */

export const SKILL_ALIAS_MAP: Record<string, string[]> = {
  html: ["HTML", "HTML5", "HTML/CSS", "HTML_CSS"],
  html5: ["HTML5", "HTML", "HTML/CSS", "HTML_CSS"],
  "html/css": ["HTML/CSS", "HTML_CSS", "HTML", "CSS", "HTML5", "CSS3"],
  "html_css": ["HTML_CSS", "HTML/CSS", "HTML", "CSS", "HTML5", "CSS3"],
  css: ["CSS", "CSS3", "HTML/CSS", "HTML_CSS", "Tailwind CSS"],
  css3: ["CSS3", "CSS", "HTML/CSS", "HTML_CSS"],
  javascript: ["JavaScript", "JS", "ES6", "ECMAScript"],
  js: ["JavaScript", "JS"],
  typescript: ["TypeScript", "TS"],
  ts: ["TypeScript", "TS"],
  react: ["React", "React.js", "ReactJS"],
  "react.js": ["React.js", "React", "ReactJS"],
  reactjs: ["React", "React.js", "ReactJS"],
  node: ["Node.js", "NodeJS", "Node"],
  "node.js": ["Node.js", "NodeJS", "Node"],
  nodejs: ["Node.js", "NodeJS", "Node"],
  next: ["Next.js", "NextJS", "Next"],
  "next.js": ["Next.js", "NextJS", "Next"],
  nextjs: ["Next.js", "NextJS", "Next"],
  vue: ["Vue.js", "VueJS", "Vue"],
  "vue.js": ["Vue.js", "VueJS", "Vue"],
  vuejs: ["Vue.js", "VueJS", "Vue"],
  express: ["Express", "Express.js"],
  "express.js": ["Express.js", "Express"],
  tailwind: ["Tailwind CSS", "TailwindCSS", "Tailwind"],
  tailwindcss: ["Tailwind CSS", "TailwindCSS", "Tailwind"],
  "tailwind css": ["Tailwind CSS", "TailwindCSS", "Tailwind"],
  "tailwind_css": ["Tailwind_CSS", "Tailwind CSS", "TailwindCSS"],
  "rest api": ["REST API", "REST APIs", "REST_API", "REST_APIs", "APIs", "API Development"],
  "rest apis": ["REST APIs", "REST API", "REST_APIs", "REST_API", "APIs", "API Development"],
  "ci/cd": ["CI/CD", "CI_CD", "CI/CD Pipelines"],
  "ci_cd": ["CI_CD", "CI/CD"],
  "ar/vr": ["AR/VR", "AR_VR", "AR/VR Development"],
  "ar_vr": ["AR_VR", "AR/VR"],
  "tcp/ip": ["TCP/IP", "TCP_IP"],
  "tcp_ip": ["TCP_IP", "TCP/IP"],
  "uart/spi/i2c": ["UART/SPI/I2C", "UART_SPI_I2C"],
  "uart_spi_i2c": ["UART_SPI_I2C", "UART/SPI/I2C"],
  aws: ["AWS", "AWS or Azure", "AWS_or_Azure"],
  azure: ["Azure", "AWS or Azure", "AWS_or_Azure"],
  "aws or azure": ["AWS or Azure", "AWS", "Azure"],
  postgres: ["PostgreSQL", "Postgres"],
  postgresql: ["PostgreSQL", "Postgres"],
  mongo: ["MongoDB", "Mongo"],
  mongodb: ["MongoDB", "Mongo"],
  docker: ["Docker", "Docker Compose"],
  k8s: ["Kubernetes", "K8s"],
  kubernetes: ["Kubernetes", "K8s"],
  "c++": ["C++", "C++ Templates", "C++_Templates"],
  "c#": ["C#", "CSharp", ".NET"],
  python: ["Python", "Python Basics", "Async Python"],
  bootstrap: ["Bootstrap", "CSS3", "HTML/CSS", "Tailwind CSS"],
};

/**
 * Resolves a raw skill name into an array of canonical variations and aliases.
 * Case-insensitive, punctuation-tolerant.
 */
export function resolveSkillAliases(skillName: string): string[] {
  const clean = (skillName || "").trim();
  if (!clean) return [];
  const lower = clean.toLowerCase();
  const variants = new Set<string>([clean]);

  const direct = SKILL_ALIAS_MAP[lower] || SKILL_ALIAS_MAP[clean.replace(/[^a-z0-9]/gi, "").toLowerCase()];
  if (direct) {
    for (const a of direct) variants.add(a);
  }

  if (lower.endsWith(".js")) {
    variants.add(clean.slice(0, -3).trim());
  } else {
    variants.add(`${clean}.js`);
  }

  if (lower.endsWith("css") && !lower.includes(" ")) {
    variants.add(`${clean.slice(0, -3).trim()} CSS`);
  }

  if (clean.includes("_")) {
    variants.add(clean.replace(/_/g, " "));
    variants.add(clean.replace(/_/g, "/"));
  }
  if (clean.includes("/")) {
    variants.add(clean.replace(/\//g, "_"));
    variants.add(clean.replace(/\//g, " "));
  }
  if (clean.includes(" ")) {
    variants.add(clean.replace(/\s+/g, "_"));
    variants.add(clean.replace(/\s+/g, ""));
  }

  return Array.from(variants);
}

