/**
 * Career path catalog for the Career Paths section and the /career-paths page.
 *
 * Every role listed here exists in the platform's role catalog
 * (`data-management/datasets/roles-and-skills/source/IT_Roles.json`), which
 * powers skill gap analysis and learning roadmaps. No inventing roles.
 */

export interface CareerPath {
  name: string;
  group: string;
  icon: string; // lucide icon key rendered by <MarketingIcon>
  summary: string;
  /** Representative skills for the role, present in the skill catalog. */
  skills: string[];
}

export const CAREER_PATHS: CareerPath[] = [
  {
    name: "Full Stack Developer",
    group: "Engineering",
    icon: "layers",
    summary: "Build complete web products end to end, from database schema to deployed UI.",
    skills: ["React", "Node.js", "SQL", "System Design", "REST APIs"],
  },
  {
    name: "Frontend Developer",
    group: "Engineering",
    icon: "monitor",
    summary: "Craft fast, accessible interfaces with modern component frameworks.",
    skills: ["JavaScript", "React", "TypeScript", "CSS", "Web Performance"],
  },
  {
    name: "Backend Developer",
    group: "Engineering",
    icon: "server",
    summary: "Design the APIs, services, and data flows that power applications.",
    skills: ["Node.js", "Java", "PostgreSQL", "REST APIs", "Microservices"],
  },
  {
    name: "Data Analyst",
    group: "Data",
    icon: "chart",
    summary: "Turn raw data into decisions with queries, dashboards, and clear reporting.",
    skills: ["SQL", "Python", "Excel", "Power BI", "Statistics"],
  },
  {
    name: "Python Developer",
    group: "Engineering",
    icon: "code",
    summary: "Ship services, automation, and data tooling in one of tech's most-used languages.",
    skills: ["Python", "FastAPI", "Django", "SQL", "Testing"],
  },
  {
    name: "Java Developer",
    group: "Engineering",
    icon: "coffee",
    summary: "Build scalable, enterprise-grade applications on the Java ecosystem.",
    skills: ["Java", "Spring Boot", "Hibernate", "SQL", "System Design"],
  },
  {
    name: "UI/UX Designer",
    group: "Design",
    icon: "palette",
    summary: "Design product experiences that are intuitive, usable, and on-brand.",
    skills: ["Figma", "User Research", "Prototyping", "Interaction Design", "Usability Testing"],
  },
  {
    name: "Cybersecurity Analyst",
    group: "Security",
    icon: "shield",
    summary: "Spot vulnerabilities, harden systems, and respond to threats.",
    skills: ["Network Security", "OWASP", "Penetration Testing", "SIEM", "Threat Analysis"],
  },
  {
    name: "Cloud Engineer",
    group: "Infrastructure",
    icon: "cloud",
    summary: "Architect, deploy, and operate reliable workloads on public cloud.",
    skills: ["AWS", "Azure", "Kubernetes", "CI/CD", "Terraform"],
  },
  {
    name: "AI/ML Engineer",
    group: "AI & Data",
    icon: "brain",
    summary: "Train, evaluate, and productionize machine learning and AI systems.",
    skills: ["Python", "Machine Learning", "PyTorch", "LLMs", "MLOps"],
  },
];
