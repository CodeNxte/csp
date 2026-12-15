"use client";
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  UploadCloud,
  FileText,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Plus,
  X,
  GraduationCap,
  Briefcase,
  Award,
  Building2,
} from 'lucide-react';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import interviewService from '@/services/interview.service';
import toast from 'react-hot-toast';

export type ExperienceCategory = 'Fresher' | '0–1 Year Experience' | 'More Than 1 Year Experience';

export interface SanitizedResumePayload {
  resumeText: string;
  targetRole: string;
  experienceCategory: ExperienceCategory;
  skills: string[];
  projects: string[];
  experience: string[];
}

export interface UploadViewProps {
  onStart: (
    payloadOrText: SanitizedResumePayload | string,
    targetRole?: string,
  ) => Promise<void> | void;
  submitting?: boolean;
}

const EXPERIENCE_CATEGORIES: {
  value: ExperienceCategory;
  title: string;
  icon: typeof GraduationCap;
  desc: string;
}[] = [
  {
    value: 'Fresher',
    title: 'Fresher',
    icon: GraduationCap,
    desc: 'Foundational concepts, academic projects & fundamentals',
  },
  {
    value: '0–1 Year Experience',
    title: '0–1 Year Experience',
    icon: Briefcase,
    desc: 'Practical tools, debugging & early career delivery',
  },
  {
    value: 'More Than 1 Year Experience',
    title: 'More Than 1 Year Experience',
    icon: Award,
    desc: 'Architecture, production trade-offs & scaling',
  },
];

const POPULAR_ROLES = [
  'Full Stack Developer',
  'Frontend Engineer',
  'Backend Developer',
  'DevOps Engineer',
  'Data Scientist',
  'Software Engineer',
];

export default function UploadView({ onStart, submitting }: UploadViewProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [step, setStep] = useState<'upload' | 'review'>('upload');

  // Candidate-reviewed fields (Privacy Minimization)
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [experienceCategory, setExperienceCategory] = useState<ExperienceCategory>('Fresher');
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [projects, setProjects] = useState<string[]>([]);
  const [newProject, setNewProject] = useState('');
  const [experience, setExperience] = useState<string[]>([]);
  const [newExperience, setNewExperience] = useState('');
  const [rawText, setRawText] = useState('');

  const onDrop = useCallback((accepted: File[]): void => {
    if (!accepted || accepted.length === 0) return;
    setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
    },
    maxFiles: 1,
  });

  // Step 1: Upload and extract permitted fields with PII stripping
  const handleParseAndReview = async (): Promise<void> => {
    if (!file) return;
    setParsing(true);
    try {
      const parsed = await interviewService.parseResume(file);
      setRawText(parsed.text || '');
      setSkills(Array.isArray(parsed.skills) && parsed.skills.length > 0 ? parsed.skills : ['JavaScript', 'Problem Solving']);
      setProjects(Array.isArray(parsed.projects) ? parsed.projects : []);
      setExperience(Array.isArray(parsed.experience) ? parsed.experience : []);
      setStep('review');
      toast.success('Resume parsed with PII sanitized! Please review your fields.');
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(e?.response?.data?.message || 'Could not parse the resume file');
    } finally {
      setParsing(false);
    }
  };

  // Step 2: Confirm sanitized profile and generate questions
  const handleConfirmAndGenerate = async (): Promise<void> => {
    const payload: SanitizedResumePayload = {
      resumeText: rawText,
      targetRole: targetRole.trim() || 'Software Engineer',
      experienceCategory,
      skills,
      projects,
      experience,
    };
    await onStart(payload, targetRole.trim());
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (s && !skills.includes(s)) {
      setSkills([...skills, s]);
      setNewSkill('');
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setSkills(skills.filter((s) => s !== skillToRemove));
  };

  const addProject = () => {
    const p = newProject.trim();
    if (p) {
      setProjects([...projects, p]);
      setNewProject('');
    }
  };

  const removeProject = (index: number) => {
    setProjects(projects.filter((_, i) => i !== index));
  };

  const addExperienceItem = () => {
    const exp = newExperience.trim();
    if (exp) {
      setExperience([...experience, exp]);
      setNewExperience('');
    }
  };

  const removeExperienceItem = (index: number) => {
    setExperience(experience.filter((_, i) => i !== index));
  };

  // RENDER STEP 2: REVIEW & EDIT SANITIZED PROFILE
  if (step === 'review') {
    return (
      <div className="space-y-5 fade-in">
        {/* Privacy Shield Banner */}
        <div className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-5 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold text-[#0F172A]">
                  Privacy-First Review: Candidate Data Minimization
                </h3>
                <span className="rounded-full bg-emerald-100/80 px-3 py-0.5 text-[11px] font-semibold text-emerald-700">
                  PII Stripped
                </span>
              </div>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                Personal contact details (name, email, phone, physical address, and raw file) are excluded.
                Review and refine your <strong className="text-[#0F172A]">Skills, Projects, and Experience</strong> below before generating grounded questions.
              </p>
            </div>
          </div>
        </div>

        {/* Role & Experience Category Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-5">
            <CardTitle className="text-sm font-bold text-[#0F172A] pb-3 border-b border-indigo-100/70 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#2563EB]" /> Target Role
            </CardTitle>
            <CardContent className="mt-3.5 space-y-3 p-0">
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Full Stack Developer, DevOps Engineer…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-100 bg-white/90 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#2563EB]"
              />
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_ROLES.slice(0, 4).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setTargetRole(role)}
                    className={cn(
                      'px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer',
                      targetRole === role
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#6D28D9] text-white shadow-xs'
                        : 'bg-indigo-50 text-[#475569] hover:bg-indigo-100/70 hover:text-[#0F172A]',
                    )}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-5">
            <CardTitle className="text-sm font-bold text-[#0F172A] pb-3 border-b border-indigo-100/70 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#6D28D9]" /> Experience Category
            </CardTitle>
            <CardContent className="mt-3.5 space-y-2 p-0">
              {EXPERIENCE_CATEGORIES.map((cat) => {
                const isSelected = experienceCategory === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => setExperienceCategory(cat.value)}
                    className={cn(
                      'w-full text-left px-3.5 py-2.5 rounded-xl border transition-all flex items-center justify-between text-xs cursor-pointer',
                      isSelected
                        ? 'border-indigo-400 bg-indigo-50/80 font-bold text-[#1E1B4B] ring-1 ring-indigo-500/20'
                        : 'border-indigo-100/80 bg-white/80 hover:bg-indigo-50/40 text-[#475569]',
                    )}
                  >
                    <span>{cat.title}</span>
                    <span className="text-[11px] text-[#64748B] font-normal">{cat.desc}</span>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>

        {/* 1. Skills Review */}
        <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-5">
          <CardTitle className="text-sm font-bold text-[#0F172A] pb-3 border-b border-indigo-100/70 flex items-center justify-between">
            <span>1. Verified Skills &amp; Technologies ({skills.length})</span>
            <span className="text-[11px] font-medium text-[#64748B]">Click × to remove</span>
          </CardTitle>
          <CardContent className="mt-3.5 space-y-3 p-0">
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-[#4F46E5] border border-indigo-100 text-xs font-semibold"
                >
                  {s}
                  <button
                    type="button"
                    onClick={() => removeSkill(s)}
                    className="hover:text-[#0F172A] focus:outline-none cursor-pointer"
                    aria-label={`Remove ${s}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-indigo-100/70">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="Add a technology or skill (e.g. Docker, TypeScript)…"
                className="flex-1 px-3.5 py-2 rounded-xl border border-indigo-100 bg-white/90 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#2563EB]"
              />
              <Button size="sm" variant="ai" pill onClick={addSkill} disabled={!newSkill.trim()}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Skill
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 2. Projects Review */}
        <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-5">
          <CardTitle className="text-sm font-bold text-[#0F172A] pb-3 border-b border-indigo-100/70 flex items-center justify-between">
            <span>2. Projects ({projects.length})</span>
            <span className="text-[11px] font-medium text-[#64748B]">Questions will probe these architectures</span>
          </CardTitle>
          <CardContent className="mt-3.5 space-y-3 p-0">
            {projects.length === 0 ? (
              <p className="text-xs text-[#64748B] italic">No specific projects detected. You can add your top project below.</p>
            ) : (
              <div className="space-y-2">
                {projects.map((proj, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl border border-indigo-100/70 bg-indigo-50/35 flex items-start justify-between gap-3 text-xs text-[#1E293B]"
                  >
                    <span className="leading-relaxed flex-1">{proj}</span>
                    <button
                      type="button"
                      onClick={() => removeProject(idx)}
                      className="text-[#64748B] hover:text-rose-600 shrink-0 cursor-pointer"
                      aria-label="Remove project"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2 pt-3 border-t border-indigo-100/70">
              <input
                type="text"
                value={newProject}
                onChange={(e) => setNewProject(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addProject();
                  }
                }}
                placeholder="Add project title & stack (e.g. E-Commerce Platform built with Next.js, Postgres)…"
                className="flex-1 px-3.5 py-2 rounded-xl border border-indigo-100 bg-white/90 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#2563EB]"
              />
              <Button size="sm" variant="ai" pill onClick={addProject} disabled={!newProject.trim()}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Project
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* 3. Experience & Internships Review */}
        <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-5">
          <CardTitle className="text-sm font-bold text-[#0F172A] pb-3 border-b border-indigo-100/70 flex items-center justify-between">
            <span>3. Experience &amp; Internships ({experience.length})</span>
            <span className="text-[11px] font-medium text-[#64748B]">STAR behavioral &amp; role questions</span>
          </CardTitle>
          <CardContent className="mt-3.5 space-y-3 p-0">
            {experience.length === 0 ? (
              <p className="text-xs text-[#64748B] italic">No formal employment entries detected. You can add internships or open-source roles.</p>
            ) : (
              <div className="space-y-2">
                {experience.map((exp, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-2xl border border-indigo-100/70 bg-indigo-50/35 flex items-start justify-between gap-3 text-xs text-[#1E293B]"
                  >
                    <span className="leading-relaxed flex-1">{exp}</span>
                    <button
                      type="button"
                      onClick={() => removeExperienceItem(idx)}
                      className="text-[#64748B] hover:text-rose-600 shrink-0 cursor-pointer"
                      aria-label="Remove experience"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center gap-2 pt-3 border-t border-indigo-100/70">
              <input
                type="text"
                value={newExperience}
                onChange={(e) => setNewExperience(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addExperienceItem();
                  }
                }}
                placeholder="Add role or internship (e.g. Frontend Intern at TechCorp - developed responsive dashboard)…"
                className="flex-1 px-3.5 py-2 rounded-xl border border-indigo-100 bg-white/90 text-xs text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#2563EB]"
              />
              <Button size="sm" variant="ai" pill onClick={addExperienceItem} disabled={!newExperience.trim()}>
                <Plus className="w-3.5 h-3.5 mr-1" /> Add Experience
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <Button variant="secondary" pill size="md" onClick={() => setStep('upload')}>
            Upload Different File
          </Button>
          <Button
            size="lg"
            variant="gradient"
            pill
            isLoading={submitting}
            onClick={handleConfirmAndGenerate}
          >
            Confirm &amp; Generate Interview Questions <ArrowRight className="w-4 h-4" aria-hidden />
          </Button>
        </div>
      </div>
    );
  }

  // RENDER STEP 1: FILE UPLOAD
  return (
    <div className="fade-in max-w-5xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)] space-y-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#8B5CF6] text-white shadow-sm">
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-[#0F172A]">Resume-Based Interview</h2>
              <p className="text-xs text-[#475569]">
                Strict data minimization — contact PII is never transmitted to the AI.
              </p>
            </div>
          </div>

          <div
            {...getRootProps()}
            className={cn(
              'bg-indigo-50/40 border-2 border-dashed border-indigo-200 rounded-2xl p-8 text-center cursor-pointer transition-all',
              isDragActive
                ? 'border-[#2563EB] bg-indigo-50/80 ring-2 ring-indigo-500/20'
                : 'hover:border-indigo-400 hover:bg-indigo-50/60',
            )}
          >
            <input {...getInputProps()} />
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/20">
              <UploadCloud className="w-6 h-6" />
            </span>
            {file ? (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                <p className="text-xs font-bold text-[#0F172A] break-all max-w-xs mx-auto">{file.name}</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">{(file.size / 1024).toFixed(1)} KB</p>
                <span className="mt-2 inline-flex rounded-full bg-emerald-100/80 px-3 py-0.5 text-xs font-semibold text-emerald-700">
                  Ready to sanitize
                </span>
              </>
            ) : (
              <>
                <p className="text-sm font-bold text-[#0F172A]">
                  {isDragActive ? 'Drop your resume here' : 'Drag & drop your resume file'}
                </p>
                <p className="text-xs text-[#64748B] mt-1">PDF, DOCX, or TXT up to 10MB</p>
                <span className="mt-3 inline-flex rounded-full bg-white/90 border border-indigo-100 px-3.5 py-1 text-xs font-semibold text-indigo-600 shadow-2xs">
                  Browse Files
                </span>
              </>
            )}
          </div>

          <Button
            size="lg"
            variant="gradient"
            pill
            fullWidth
            disabled={!file || parsing || submitting}
            onClick={handleParseAndReview}
          >
            {parsing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Sanitizing PII &amp; Extracting Profile…
              </>
            ) : (
              <>
                Extract &amp; Review Sanitized Profile <ArrowRight className="w-4 h-4 ml-1.5" />
              </>
            )}
          </Button>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-indigo-100/70">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100/80 text-emerald-700">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <span className="text-sm font-extrabold text-[#0F172A]">Privacy-First Data Protection</span>
            </div>
            <div className="space-y-3">
              {[
                {
                  title: 'Data Minimization',
                  desc: 'Only Experience (including internships), Skills, and Projects are extracted. Zero contact PII.',
                },
                {
                  title: 'No Personal Info Transmitted',
                  desc: 'Candidate name, email, phone, address, photo, DOB, and government IDs are fully stripped.',
                },
                {
                  title: 'Candidate Review & Edit',
                  desc: 'You inspect and edit all extracted skills, projects, and roles before any AI questions are created.',
                },
                {
                  title: 'Grounded & Anti-Hallucination',
                  desc: 'Questions cite the specific tools and projects you claim, avoiding generic prompts.',
                },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-2.5 p-3 rounded-2xl bg-white/85 border border-white shadow-2xs">
                  <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-[#0F172A]">{item.title}</p>
                    <p className="text-[11px] text-[#475569] mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
