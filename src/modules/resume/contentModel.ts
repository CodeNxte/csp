/**
 * Resume Studio canonical content model.
 * Normalizes legacy flat content into the canonical shape, guarantees
 * entry ids + section order + hidden list, and never drops unknown keys.
 */

/** Metadata for a resume section, core sections cannot be removed. */
export interface SectionDef {
  key: string;
  label: string;
  core: boolean;
}

/** Completeness breakdown: overall percentage plus actionable gaps. */
export interface Completeness {
  /** 0-100. */
  pct: number;
  /** Human-readable descriptions of what is missing. */
  missing: string[];
}

/** A user-defined section appended after the built-in ones. */
export type CustomSection = {
  id: string;
  title?: string;
  content?: string;
  [key: string]: unknown;
};

/**
 * Contact details block. All fields are optional because legacy rows are sparse.
 *
 * Declared as a type alias (not an interface) on purpose: alias types get an
 * implicit index signature, which is what lets them flow into the loose
 * `Record<string, unknown>` boundaries the API and the legacy normalizer use.
 */
export type PersonalInfo = {
  fullName?: string;
  jobTitle?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  website?: string;
  /** Only rendered by the photo templates. */
  photoUrl?: string;
  /** Only rendered by the quote templates. */
  quote?: string;
};

export type ExperienceEntry = {
  /** Stable id, assigned by the normalizer so reordering never loses focus. */
  id: string;
  title?: string;
  company?: string;
  location?: string;
  /** `YYYY-MM`, matching `<input type="month">`. */
  startDate?: string;
  endDate?: string;
  current?: boolean;
  bullets?: string[];
};

export type EducationEntry = {
  id: string;
  degree?: string;
  field?: string;
  school?: string;
  location?: string;
  gradYear?: string;
  /** Optional GPA label, rendered when present. */
  gpa?: string;
};

export type ProjectEntry = {
  id: string;
  name?: string;
  /** Legacy alias for `name`, accepted by the normalizer. */
  title?: string;
  tech?: string;
  link?: string;
  bullets?: string[];
};

/** A skills block: a titled group of items. */
export type SkillGroup = {
  group?: string;
  items?: string[];
};

/** Certifications / achievements entries. */
export type CredentialEntry = {
  id: string;
  name?: string;
  title?: string;
  issuer?: string;
  year?: string;
  description?: string;
};

/** Free-form list entries (languages, volunteering, publications, awards, …). */
export type SimpleEntry = {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  issuer?: string;
  org?: string;
  role?: string;
  venue?: string;
  link?: string;
  level?: string;
  year?: string;
  relation?: string;
  contact?: string;
  [key: string]: unknown;
};

/** Any entry the generic list editor can render. */
export type ResumeEntry = ExperienceEntry | EducationEntry | ProjectEntry | CredentialEntry | SimpleEntry;

/** A freshly-created entry: the id is assigned by `appendEntry`. */
export type ResumeEntryInput = Partial<
  Omit<ExperienceEntry, 'id'> &
    Omit<EducationEntry, 'id'> &
    Omit<ProjectEntry, 'id'> &
    Omit<CredentialEntry, 'id'> &
    Omit<SimpleEntry, 'id'>
>;

/** Sections whose value is an entry list. */
export const LIST_SECTION_KEYS = [
  'experience',
  'education',
  'projects',
  'certifications',
  'achievements',
  'strengths',
  'languages',
  'volunteering',
  'publications',
  'awards',
  'interests',
  'references',
] as const;

/** Any of the section keys whose value is an entry list. */
export type ListSectionKey = (typeof LIST_SECTION_KEYS)[number];

/** Narrow an arbitrary section key to a list section. */
export function isListSectionKey(key: string | undefined): key is ListSectionKey {
  return !!key && (LIST_SECTION_KEYS as readonly string[]).includes(key);
}

/**
 * The canonical resume content shape.
 *
 * Every block is optional: rows stored before the canonical model (and
 * hand-written imports) may omit any of them, and `normalizeContent` fills the
 * gaps. The trailing index signature is deliberate - unknown keys are preserved
 * verbatim so a newer client can round-trip content an older build never knew
 * about.
 */
export interface ResumeExperienceEntry {
  id: string;
  role: string;
  company: string;
  startDate: string;
  endDate: string;
  current?: boolean;
  bullets: string[];
}

export interface ResumeEducationEntry {
  id: string;
  degree: string;
  institution: string;
  year: string;
  gpa?: string;
}

export interface ResumeProjectEntry {
  id: string;
  name: string;
  techStack: string[];
  link?: string;
  bullets: string[];
}

export interface ResumeContent {
  schemaVersion?: number;
  personal?: PersonalInfo;
  personalInfo?: PersonalInfo & { headline?: string };
  summary?: string;
  experience?: ExperienceEntry[];
  education?: EducationEntry[];
  skills?: SkillGroup[];
  projects?: ProjectEntry[];
  certifications?: CredentialEntry[];
  achievements?: CredentialEntry[];
  /** Key strengths (used by several legacy-30 templates). */
  strengths?: CredentialEntry[];
  languages?: SimpleEntry[];
  volunteering?: SimpleEntry[];
  publications?: SimpleEntry[];
  awards?: SimpleEntry[];
  /** Stored as a flat list of labels - edited comma-separated in the Studio. */
  interests?: string[];
  references?: SimpleEntry[];
  customSections?: CustomSection[];
  sectionOrder?: string[];
  hiddenSections?: string[];
  /** Word-like doc metrics (type size, spacing, alignment) - not a section. */
  formatting?: unknown;
  [key: string]: unknown;
}

export const SECTION_DEFS: SectionDef[] = [
  { key: 'personal', label: 'Personal Information', core: true },
  { key: 'summary', label: 'Professional Summary', core: true },
  { key: 'experience', label: 'Work Experience', core: true },
  { key: 'education', label: 'Education', core: true },
  { key: 'skills', label: 'Skills', core: true },
  { key: 'projects', label: 'Projects', core: true },
  { key: 'certifications', label: 'Certifications', core: true },
  { key: 'achievements', label: 'Achievements', core: true },
  { key: 'strengths', label: 'Key Strengths', core: false },
  { key: 'languages', label: 'Languages', core: false },
  { key: 'volunteering', label: 'Volunteering', core: false },
  { key: 'publications', label: 'Publications', core: false },
  { key: 'awards', label: 'Awards', core: false },
  { key: 'interests', label: 'Interests', core: false },
  { key: 'references', label: 'References', core: false },
];

export const DEFAULT_ORDER: string[] = [
  'personal', 'summary', 'experience', 'skills', 'projects',
  'education', 'certifications', 'achievements',
];

export const nid = (p = 'e'): string => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/**
 * Read a list section.
 *
 * The content object carries a loose index signature for forward-compatibility,
 * so this is the single place that narrows a section value back to an entry
 * list - callers stay strongly typed.
 */
export function listOf(content: ResumeContent | undefined, key: ListSectionKey): ResumeEntry[] {
  const value = content?.[key];
  return Array.isArray(value) ? (value as ResumeEntry[]) : [];
}

/**
 * Build the patch that appends an entry to a list section.
 *
 * The cast is safe because the entry is normalized by `normalizeContent` before
 * it is persisted, and every reader goes through `listOf`.
 */
export function appendEntry(
  content: ResumeContent,
  key: ListSectionKey,
  entry: ResumeEntryInput,
): Partial<ResumeContent> {
  return { [key]: [...listOf(content, key), { id: nid(), ...entry } as ResumeEntry] };
}

/** Build the patch that merges `updates` into one entry of a list section. */
export function updateEntryPatch(
  content: ResumeContent,
  key: ListSectionKey,
  id: string,
  updates: ResumeEntryInput,
): Partial<ResumeContent> {
  return {
    [key]: listOf(content, key).map((e) => (e.id === id ? ({ ...e, ...updates } as ResumeEntry) : e)),
  };
}

/** Build the patch that drops one entry from a list section. */
export function removeEntryPatch(
  content: ResumeContent,
  key: ListSectionKey,
  id: string,
): Partial<ResumeContent> {
  return { [key]: listOf(content, key).filter((e) => e.id !== id) };
}

export function blankContent(): ResumeContent {
  return {
    schemaVersion: 1,
    personal: { fullName: '', jobTitle: '', email: '', phone: '', location: '', linkedin: '', github: '', website: '' },
    summary: '',
    experience: [],
    education: [],
    skills: [],
    projects: [],
    certifications: [],
    achievements: [],
    strengths: [],
    languages: [],
    volunteering: [],
    publications: [],
    awards: [],
    interests: [],
    references: [],
    customSections: [],
    sectionOrder: [...DEFAULT_ORDER],
    hiddenSections: ['references'],
    formatting: { fontSize: 10, lineHeight: 1.4, paragraphGap: 3, sectionGap: 15, align: 'left' },
  };
}

/** Attach a stable id to every entry that lacks one (legacy rows). */
function withIds<T>(list: unknown): T[] {
  if (!Array.isArray(list)) return [];
  return list.map((e) =>
    e && typeof e === 'object' ? ((e as { id?: unknown }).id ? e : { ...e, id: nid() }) : e,
  ) as T[];
}

function bulletsToArray(v: unknown): string[] {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') return v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  return [];
}

/** Coerce a legacy value (string, number, null) to a string. */
function toStr(v: unknown): string {
  return v === undefined || v === null ? '' : String(v);
}

/** Normalize legacy flat content (name/email/skills-string/single experience) into canonical shape. */
export function normalizeContent(raw: Record<string, unknown> = {}): ResumeContent {
  const src: Record<string, unknown> = raw && typeof raw === 'object' ? raw : {};
  const base = blankContent();

  // Legacy flat personal keys
  const personal: PersonalInfo = {
    ...(base.personal as PersonalInfo),
    ...(src.personal && typeof src.personal === 'object' ? (src.personal as PersonalInfo) : {}),
  };
  for (const k of ['fullName', 'name']) if (!personal.fullName && src[k]) personal.fullName = String(src[k]);
  for (const k of ['jobTitle', 'headline', 'title']) if (!personal.jobTitle && typeof src[k] === 'string') personal.jobTitle = src[k];
  const contactKeys = ['email', 'phone', 'location', 'linkedin', 'github', 'website'] as const;
  for (const k of contactKeys) {
    if (src[k]) (personal as Record<string, string | undefined>)[k] = String(src[k]);
  }
  if (src.summary && typeof src.summary === 'string') base.summary = src.summary;
  else if (src.objective && typeof src.objective === 'string') base.summary = src.objective;

  // Experience: array of objects, single object, or legacy description string
  if (Array.isArray(src.experience) && src.experience.length) {
    base.experience = src.experience.map((e) => {
      if (typeof e === 'string') return { id: nid(), title: '', company: '', location: '', startDate: '', endDate: '', current: false, bullets: [e] };
      return {
        id: e.id || nid(), title: e.title || e.role || '', company: e.company || '',
        location: e.location || '', startDate: e.startDate || '', endDate: e.endDate || '',
        current: !!e.current, bullets: bulletsToArray(e.bullets ?? e.description),
      };
    });
  } else if (src.experience && typeof src.experience === 'object' && !Array.isArray(src.experience)) {
    const e = src.experience as Record<string, unknown>;
    base.experience = [{
      id: nid(), title: toStr(e.jobTitle) || toStr(e.title), company: toStr(e.company), location: '',
      startDate: '', endDate: '', current: false, bullets: bulletsToArray(e.description),
    }];
  }

  if (Array.isArray(src.education) && src.education.length) {
    base.education = src.education.map((e) => (typeof e === 'string'
      ? { id: nid(), degree: e, field: '', school: '', location: '', gradYear: '' }
      : { id: e.id || nid(), degree: e.degree || '', field: e.field || '', school: e.school || e.institution || '', location: e.location || '', gradYear: e.gradYear || e.year || '' }));
  } else if (src.education && typeof src.education === 'object' && !Array.isArray(src.education)) {
    const e = src.education as Record<string, unknown>;
    base.education = [{ id: nid(), degree: toStr(e.degree), field: '', school: toStr(e.institution) || toStr(e.school), location: '', gradYear: toStr(e.year) || toStr(e.gradYear) }];
  }

  // Skills: grouped array, flat string array, or legacy comma string
  if (Array.isArray(src.skills) && src.skills.length) {
    base.skills = typeof src.skills[0] === 'string'
      ? [{ group: 'Skills', items: src.skills }]
      : src.skills.map((g) => (typeof g === 'string' ? { group: 'Skills', items: [g] } : { group: g.group || 'Skills', items: bulletsToArray(g.items) }));
  } else if (typeof src.skills === 'string' && src.skills.trim()) {
    base.skills = [{ group: 'Skills', items: src.skills.split(/[,;•\n]/).map((s) => s.trim()).filter(Boolean) }];
  }

  if (Array.isArray(src.projects)) {
    base.projects = src.projects.map((p) => (typeof p === 'string'
      ? { id: nid(), name: p, tech: '', link: '', bullets: [] }
      : { id: p.id || nid(), name: p.name || p.title || '', tech: p.tech || '', link: p.link || '', bullets: bulletsToArray(p.bullets ?? p.description) }));
  }
  for (const key of ['certifications', 'achievements', 'strengths']) {
    if (Array.isArray(src[key])) {
      base[key] = src[key].map((item) => {
        if (typeof item === 'string') return key === 'certifications'
          ? { id: nid(), name: item, issuer: '', year: '' }
          : { id: nid(), title: item, description: '' };
        return { id: item.id || nid(), ...item };
      });
    }
  }
  for (const key of ['languages', 'volunteering', 'publications', 'awards', 'interests', 'references', 'customSections']) {
    if (src[key] !== undefined) base[key] = src[key];
  }
  const storedLanguages: unknown = base.languages;
  base.languages = Array.isArray(storedLanguages) && typeof storedLanguages[0] === 'string'
    ? storedLanguages.map((l) => ({ id: nid(), name: String(l), level: '' }))
    : withIds<SimpleEntry>(storedLanguages);
  base.customSections = withIds<CustomSection>(base.customSections);

  // Editor formatting rides along verbatim (never a section, never dropped).
  if (src.formatting && typeof src.formatting === 'object') base.formatting = src.formatting;
  // Section order: keep stored, else default; append missing known + custom ids.
  const stored = Array.isArray(src.sectionOrder) ? (src.sectionOrder.filter(Boolean) as string[]) : null;  const order = stored || [...DEFAULT_ORDER];
  for (const d of SECTION_DEFS) if (!order.includes(d.key)) order.push(d.key);
  for (const c of (base.customSections as CustomSection[])) {
    if (c.id && !order.includes(c.id)) order.push(c.id);
  }
  base.sectionOrder = order;
  base.hiddenSections = Array.isArray(src.hiddenSections) ? src.hiddenSections : ['references'];

  // Preserve unknown keys verbatim (forward-compat).
  const known = new Set(['schemaVersion', 'personal', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications', 'achievements', 'strengths', 'languages', 'volunteering', 'publications', 'awards', 'interests', 'references', 'customSections', 'sectionOrder', 'hiddenSections', 'formatting']);
  const out: ResumeContent = { ...base, personal };
  for (const k of Object.keys(src)) if (!known.has(k)) out[k] = src[k];
  return out;
}

// ── Completeness: weights sum to 100; hidden sections excluded ──
const WEIGHTS: Record<string, number> = { personal: 20, summary: 15, experience: 20, education: 10, skills: 15, projects: 10, certifications: 5, contactLinks: 5 };

function filledCount(values: unknown[], total: number): number {
  const f = values.filter((v) => String(v || '').trim()).length;
  return total ? f / total : 0;
}

export function computeCompleteness(content: Record<string, unknown> = {}): Completeness {
  const c: Record<string, unknown> = content && typeof content === 'object' ? content : {};
  const hidden = new Set((c.hiddenSections as string[]) || []);
  const missing: string[] = [];
  let earned = 0;
  let total = 0;

  const take = (key: string, weight: number, ratio: number, missingLabel: string | null): void => {
    if (hidden.has(key)) return;
    total += weight;
    earned += weight * Math.max(0, Math.min(1, ratio));
    if (ratio < 1 && missingLabel) missing.push(missingLabel);
  };

  const p = (c.personal as PersonalInfo) || {};
  take('personal', WEIGHTS.personal, filledCount([p.fullName, p.email], 2), !p.fullName ? 'Add your full name' : (!p.email ? 'Add your email' : null));
  const links = [p.phone, p.location, p.linkedin, p.github, p.website].filter((v) => String(v || '').trim()).length;
  if (!hidden.has('personal')) {
    total += WEIGHTS.contactLinks;
    earned += WEIGHTS.contactLinks * Math.min(1, links / 2);
    if (links === 0) missing.push('Add contact links (phone, LinkedIn)');
  }
  const summaryLen = String(c.summary || '').trim().length;
  take('summary', WEIGHTS.summary, summaryLen >= 40 ? 1 : summaryLen / 40, summaryLen < 40 ? 'Write a professional summary (40+ characters)' : null);
  const exp = Array.isArray(c.experience) ? c.experience : [];
  take('experience', WEIGHTS.experience, exp.length ? (exp.some((e) => (e.bullets || []).length) ? 1 : 0.6) : 0, exp.length ? null : 'Add at least one work experience entry');
  const edu = Array.isArray(c.education) ? c.education : [];
  take('education', WEIGHTS.education, edu.length ? 1 : 0, edu.length ? null : 'Add your education');
  const skillItems = (Array.isArray(c.skills) ? c.skills : []).flatMap((g) => (typeof g === 'string' ? [g] : (g.items || []))).filter(Boolean);
  take('skills', WEIGHTS.skills, Math.min(1, skillItems.length / 6), skillItems.length < 6 ? `Add skills (${skillItems.length}/6 minimum)` : null);
  const proj = Array.isArray(c.projects) ? c.projects : [];
  take('projects', WEIGHTS.projects, proj.length ? 1 : 0.3, proj.length ? null : 'Add a project (recommended)');
  const cert = Array.isArray(c.certifications) ? c.certifications : [];
  take('certifications', WEIGHTS.certifications, cert.length ? 1 : 0.4, null);

  const pct = total ? Math.round((earned / total) * 100) : 0;
  return { pct, missing };
}

export interface NormalizedSharedResumeContent {
  personalInfo: PersonalInfo & { headline?: string };
  summary: string;
  skills: string[];
  experience: ResumeExperienceEntry[];
  projects: ResumeProjectEntry[];
  education: ResumeEducationEntry[];
}

/** Normalize stored resume JSON into the flat view shape consumed by SharedResumePage. */
export function normalizeResumeContent(raw: unknown): NormalizedSharedResumeContent {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const canon = normalizeContent(src);
  const rawPi = src.personalInfo && typeof src.personalInfo === 'object'
    ? (src.personalInfo as PersonalInfo & { headline?: string })
    : undefined;
  const p = canon.personal ?? {};
  const personalInfo: PersonalInfo & { headline?: string } = {
    ...p,
    ...rawPi,
    fullName: rawPi?.fullName || p.fullName || '',
    headline: rawPi?.headline || p.jobTitle || (typeof src.title === 'string' ? src.title : '') || '',
    email: rawPi?.email || p.email || '',
    phone: rawPi?.phone || p.phone || '',
    location: rawPi?.location || p.location || '',
    linkedin: rawPi?.linkedin || p.linkedin || '',
    github: rawPi?.github || p.github || '',
  };

  const skills: string[] = Array.isArray(src.skills) && typeof src.skills[0] === 'string'
    ? (src.skills as string[])
    : (canon.skills || []).flatMap((g) => g.items || []);

  const experience: ResumeExperienceEntry[] = (canon.experience || []).map((e, i) => ({
    id: e.id || `exp-${i}`,
    role: e.title || ((e as unknown as Record<string, unknown>).role as string) || '',
    company: e.company || '',
    startDate: e.startDate || '',
    endDate: e.endDate || '',
    current: Boolean(e.current),
    bullets: e.bullets || [],
  }));

  const projects: ResumeProjectEntry[] = (canon.projects || []).map((pr, i) => {
    const rec = pr as unknown as Record<string, unknown>;
    const stack = Array.isArray(rec.techStack)
      ? rec.techStack.map(String)
      : typeof pr.tech === 'string' && pr.tech
        ? pr.tech.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
    return {
      id: pr.id || `proj-${i}`,
      name: pr.name || pr.title || '',
      techStack: stack,
      link: pr.link,
      bullets: pr.bullets || [],
    };
  });

  const education: ResumeEducationEntry[] = (canon.education || []).map((ed, i) => ({
    id: ed.id || `edu-${i}`,
    degree: ed.degree || '',
    institution: ed.school || ((ed as unknown as Record<string, unknown>).institution as string) || '',
    year: ed.gradYear || ((ed as unknown as Record<string, unknown>).year as string) || '',
    gpa: ed.gpa,
  }));

  return {
    personalInfo,
    summary: canon.summary || '',
    skills,
    experience,
    projects,
    education,
  };
}

const contentModel = { blankContent, normalizeContent, normalizeResumeContent, computeCompleteness, SECTION_DEFS, DEFAULT_ORDER, nid };

export default contentModel;
