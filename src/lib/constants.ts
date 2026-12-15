"use client";

/** Shared, framework-agnostic catalogs and constants. */

export interface NavItem {
  label: string;
  path: string;
  /** lucide-react icon name, resolved by the consumer. */
  icon: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: 'LayoutDashboard' },
  { label: 'Resume Builder', path: '/resume', icon: 'FileText' },
  { label: 'AI Content Studio', path: '/content', icon: 'PenTool' },
  { label: 'AI Interview Studio', path: '/studio', icon: 'Video' },
  { label: 'Skill Engine', path: '/skills', icon: 'Brain' },
  { label: 'Voice Practice', path: '/voice', icon: 'Mic' },
  { label: 'Pricing', path: '/pricing', icon: 'CreditCard' },
];

export const RESUME_TEMPLATE_CATEGORIES = ['ATS', 'Modern', 'Professional', 'Minimal', 'Creative', 'Fresher'] as const;
export type ResumeTemplateCategory = (typeof RESUME_TEMPLATE_CATEGORIES)[number];

export interface ResumeTemplate {
  id: string;
  name: string;
  category: string;
  tags: string[];
  color: string;
  atsLevel: string;
  description: string;
}

export const RESUME_TEMPLATES: ResumeTemplate[] = [
  { id: 's30-01', name: 'Classic Centered', category: 'Professional', tags: ['Centered', 'Single-column'], color: '#555555', atsLevel: 'High', description: 'Centered classic single column with right-aligned dates and inline skills.' },
  { id: 's30-02', name: 'Blue Two-Column + Photo', category: 'Modern', tags: ['Photo', 'Two-column'], color: '#1683f4', atsLevel: 'Medium', description: 'Blue two-column with photo header and dotted achievement markers.' },
  { id: 's30-03', name: 'Blue Two-Column', category: 'Modern', tags: ['Two-column'], color: '#1683f4', atsLevel: 'Medium', description: 'Clean blue two-column; strengths and languages ride in the rail.' },
  { id: 's30-04', name: 'Light Two-Column', category: 'Minimal', tags: ['Minimal', 'Two-column'], color: '#666666', atsLevel: 'Medium', description: 'Light grey two-column with soft rules for a quiet, readable page.' },
  { id: 's30-05', name: 'Teal Sidebar Left', category: 'Professional', tags: ['Sidebar', 'Two-column'], color: '#0a7f78', atsLevel: 'Medium', description: 'Dark-teal left sidebar for strengths; white career column on the right.' },
  { id: 's30-06', name: 'Bold Black Headings', category: 'Minimal', tags: ['Minimal', 'Bold'], color: '#111111', atsLevel: 'Medium', description: 'High-contrast black headings with dashed separators and bar markers.' },
  { id: 's30-07', name: 'Navy Header Band', category: 'Professional', tags: ['Banner', 'Photo'], color: '#27386a', atsLevel: 'Medium', description: 'Full-width navy header band with photo and a dense career column.' },
  { id: 's30-08', name: 'Bold Black + Projects', category: 'Minimal', tags: ['Minimal', 'Projects'], color: '#111111', atsLevel: 'Medium', description: 'Bold black headings with a projects-first right rail and photo.' },
  { id: 's30-09', name: 'Teal Sidebar Right Serif', category: 'Professional', tags: ['Sidebar', 'Serif'], color: '#0a7f78', atsLevel: 'Medium', description: 'Serif teal sidebar on the right; timeless executive reading order.' },
  { id: 's30-10', name: 'Blue Photo + Dots', category: 'Modern', tags: ['Photo', 'Two-column'], color: '#1683f4', atsLevel: 'Medium', description: 'Photo header with underlined skills and language dot ratings.' },
  { id: 's30-11', name: 'Gold Timeline', category: 'Creative', tags: ['Timeline', 'Single-column'], color: '#b07a12', atsLevel: 'Medium', description: 'Gold-accent single column with a career timeline spine.' },
  { id: 's30-12', name: 'Bold Blue Bars + Photo', category: 'Modern', tags: ['Photo', 'Bold'], color: '#1683f4', atsLevel: 'Medium', description: 'Bold rules with photo header and skill chips in the rail.' },
  { id: 's30-13', name: 'Minimal Mono', category: 'ATS', tags: ['ATS Optimized'], color: '#333333', atsLevel: 'Maximum', description: 'Safest single-column mono layout. Maximum parser compatibility.' },
  { id: 's30-14', name: 'Executive Navy Fill', category: 'ATS', tags: ['ATS Optimized', 'Executive'], color: '#14365d', atsLevel: 'Maximum', description: 'Safest ATS layout with filled navy section headings.' },
  { id: 's30-15', name: 'Green Accent Bar', category: 'ATS', tags: ['ATS Optimized'], color: '#0b6e4f', atsLevel: 'Maximum', description: 'Safest single column with a green left-bar heading treatment.' },
  { id: 's30-16', name: 'Compact Green Two-Column', category: 'Modern', tags: ['Two-column'], color: '#2e7d32', atsLevel: 'Medium', description: 'Compact green two-column with short-rule headings and dot markers.' },
  { id: 's30-17', name: 'Purple Narrow Left Column', category: 'Creative', tags: ['Two-column', 'Photo'], color: '#6a1b9a', atsLevel: 'Medium', description: 'Purple narrow left rail with photo; career history on the right.' },
  { id: 's30-18', name: 'Maroon Header Band', category: 'Professional', tags: ['Banner', 'Photo'], color: '#7b1e3a', atsLevel: 'Medium', description: 'Maroon full-width header band with photo and left-bar headings.' },
  { id: 's30-19', name: 'Charcoal Sidebar Left', category: 'Modern', tags: ['Sidebar', 'Two-column'], color: '#2b2f36', atsLevel: 'Medium', description: 'Charcoal left sidebar with burnt-orange accents; strong contrast.' },
  { id: 's30-20', name: 'Light Grey Sidebar Right', category: 'Modern', tags: ['Sidebar'], color: '#1565c0', atsLevel: 'High', description: 'Light-grey right sidebar; prints cleanly and parses reliably.' },
  { id: 's30-21', name: 'Light Teal Sidebar Left', category: 'Fresher', tags: ['Sidebar', 'Fresher'], color: '#00897b', atsLevel: 'High', description: 'Light left sidebar in soft teal; friendly fresher-ready layout.' },
  { id: 's30-22', name: 'Blue Top Bar', category: 'ATS', tags: ['ATS Optimized'], color: '#0d47a1', atsLevel: 'Maximum', description: 'Safest single column with a blue top bar and double-rule headings.' },
  { id: 's30-23', name: 'Blue Timeline', category: 'ATS', tags: ['ATS Optimized', 'Timeline'], color: '#1565c0', atsLevel: 'High', description: 'Readable timeline spine in a safe single-column flow.' },
  { id: 's30-24', name: 'Purple Timeline + Photo', category: 'ATS', tags: ['ATS Optimized', 'Photo'], color: '#6a1b9a', atsLevel: 'High', description: 'Photo header with a purple timeline; still a linear safe flow.' },
  { id: 's30-25', name: 'Slate Centered Two-Column', category: 'Professional', tags: ['Centered', 'Two-column'], color: '#37474f', atsLevel: 'Medium', description: 'Centered slate two-column with double-rule headings and separators.' },
  { id: 's30-26', name: 'Boxed Header Centered', category: 'ATS', tags: ['ATS Optimized', 'Centered'], color: '#004d40', atsLevel: 'Maximum', description: 'Safest centered layout with a boxed header and dotted headings.' },
  { id: 's30-27', name: 'Serif Classic', category: 'ATS', tags: ['ATS Optimized', 'Serif'], color: '#333333', atsLevel: 'Maximum', description: 'Timeless serif single column. The safest choice for any parser.' },
  { id: 's30-28', name: 'Serif Burgundy Two-Column', category: 'Professional', tags: ['Serif', 'Two-column'], color: '#7b1e3a', atsLevel: 'Medium', description: 'Burgundy serif two-column with bar markers and double rules.' },
  { id: 's30-29', name: 'Orange Modern + Photo', category: 'Creative', tags: ['Photo', 'Two-column'], color: '#ef6c00', atsLevel: 'Medium', description: 'Warm orange modern two-column with photo and dot markers.' },
  { id: 's30-30', name: 'Slate Header Band', category: 'ATS', tags: ['ATS Optimized', 'Banner'], color: '#1f2937', atsLevel: 'Maximum', description: 'Safest slate header band with photo; linear single-column body.' },
];




export const COLOR_PRESETS: ColorPreset[] = [
  { name: 'Editorial Luxury', primary: '#2563EB', accent: '#2563EB' },
  { name: 'Sapphire', primary: '#1D4ED8', accent: '#3B82F6' },
  { name: 'Amethyst', primary: '#2563EB', accent: '#2563EB' },
  { name: 'Slate Luxury', primary: '#0F172A', accent: '#2563EB' },
  { name: 'Indigo Accent', primary: '#4338CA', accent: '#2563EB' },
];

export interface ColorPreset {
  name: string;
  primary: string;
  accent: string;
}

/* Plan catalog - mirrors the server PLANS catalog.
 * The server is authoritative at checkout (amounts derived server-side);
 * keep names/prices/features in sync when plans change. */
export interface PlanFeature {
  name: string;
  price: number;
  priceLabel: string;
  period: string;
  popular: boolean;
  badge: string | null;
  desc: string;
  features: string[];
}

export const PLAN_FEATURES: Record<string, PlanFeature> = {
  free: {
    name: 'Free',
    price: 0,
    priceLabel: '₹0',
    period: '',
    popular: false,
    badge: null,
    desc: 'For initial profile setup and baseline checks',
    features: [
      '3 resumes / ATS scans',
      '5 AI chats/month',
      '3 interviews/month',
      'Basic analytics',
      'Core Skill Engine & Aptitude',
    ],
  },
  pro: {
    name: 'Pro',
    price: 499,
    priceLabel: '₹499/mo',
    period: '/mo',
    popular: true,
    badge: 'Most popular',
    desc: 'For full access across every AI prep studio',
    features: [
      'Unlimited resumes & ATS scans',
      'Unlimited AI chats',
      'Unlimited interviews',
      'Full CareerScore™ analytics',
      'AI Interview Studio',
      'Voice, Vocab & Speed Drills',
      'AI Content Studio',
      'Priority support',
    ],
  },
  starter: {
    name: 'Starter',
    price: 199,
    priceLabel: '₹199/mo',
    period: '/mo',
    popular: false,
    badge: null,
    desc: 'For focused job seekers',
    features: [
      '10 resumes / ATS scans',
      '20 AI chats/day',
      '10 interviews/month',
      'Role-based ATS JD scan',
      'Skill Engine diagnostics',
      'Full CareerScore™ analytics',
    ],
  },
  pro_annual: {
    name: 'Pro Annual',
    price: 3999,
    priceLabel: '₹3,999/yr',
    period: '/yr',
    popular: false,
    badge: 'Best value',
    desc: 'Pro, billed yearly - save 33%',
    features: [
      'Everything in Pro',
      'Unlimited resumes & ATS scans',
      'Unlimited AI chats',
      'Unlimited interviews',
      'Full CareerScore™ analytics',
      'Priority support',
    ],
  },
};

export const EXPERIENCE_LEVELS = ['Entry', 'Mid', 'Senior', 'Lead', 'Executive'] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];
export const ROLE_CATEGORIES = ['Tech', 'Marketing', 'Design', 'Finance'] as const;
export const SKILL_DOMAINS = ['Frontend', 'Backend', 'DevOps', 'Data Science', 'Design', 'Marketing'] as const;
export const VOICE_TOPICS = ['Job Interview', 'Presentation', 'Cold Call'] as const;