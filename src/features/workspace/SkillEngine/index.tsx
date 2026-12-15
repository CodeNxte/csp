"use client";
import { useCallback, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { BrainCircuit, Sparkles, ArrowRight, Pencil, Check } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import SkillEngineTabs from '@/features/workspace/SkillEngine/components/SkillEngineTabs';
import type { SkillEngineSubpage } from '@/features/workspace/SkillEngine/components/SkillEngineTabs';
import SkillEngineAnalytics from '@/features/workspace/SkillEngine/components/SkillEngineAnalytics';
import TestSection from '@/features/workspace/SkillEngine/components/TestSection';
import GapSection from '@/features/workspace/SkillEngine/components/GapSection';
import RoadmapSection from '@/features/workspace/SkillEngine/components/RoadmapSection';
import TestHistoryLedger from '@/features/workspace/SkillEngine/components/TestHistoryLedger';
import { skillEngineService } from '@/services/skillEngine.service';
import { useTabQuery } from '@/hooks/useTabQuery';
import { useAuthStore } from '@/stores/auth-store';
import { authService } from '@/services/auth.service';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';

const PAGE_KEYS: Record<SkillEngineSubpage, string[]> = {
  test: ['test-meta', 'initial-skill-roadmap', 'skill-roadmap-tracks'],
  gaps: ['skill-engine-test-history', 'skill-roadmap-tracks', 'skill-engine-analysis'],
  roadmap: ['target-role-roadmap'],
  history: ['skill-engine-test-history'],
  overview: ['skill-engine-analysis', 'skill-engine-test-history', 'role-catalog'],
};

export default function SkillEngine() {
  const user = useAuthStore((s) => s.user);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const hasTargetRole = Boolean(
    user?.target_role ||
    user?.targetRole ||
    (user?.careerTarget as { targetRole?: string })?.targetRole
  );
  const isAdmin = Boolean(user && ["admin", "super_admin", "content_admin"].includes(user.role));
  // Derived (no effect): the focused prompt shows whenever a signed-in
  // non-admin user has no target role yet, and disappears once it is saved.
  const roleModalOpen = Boolean(user) && !isAdmin && !hasTargetRole;
  const activeRoleLabel =
    (user?.target_role as string | undefined) ||
    (user?.targetRole as string | undefined) ||
    (user?.careerTarget as { targetRole?: string } | undefined)?.targetRole ||
    '';
  const [targetRoleInput, setTargetRoleInput] = useState('');
  const [editingRole, setEditingRole] = useState(false);
  const [savingRole, setSavingRole] = useState(false);

  const [activeSubpage, setActiveSubpage] = useTabQuery<SkillEngineSubpage>({
    defaultTab: "overview",
    validTabs: ["overview", "test", "gaps", "roadmap", "history"] as const,
    aliasMap: {
      analytics: "overview",
      analytical: "overview",
      "gap-analysis": "gaps",
      gap: "gaps",
    },
    storageKey: "careersphere.skillengine.tab",
  });

  const queryClient = useQueryClient();

  const handleSaveRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!targetRoleInput.trim()) return;
    setSavingRole(true);
    try {
      await authService.updateProfile({ target_role: targetRoleInput.trim() });
      await fetchProfile();
      // Let the Skill Engine re-resolve its role-scoped data for the new role.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['skill-roadmap-tracks'] }),
        queryClient.invalidateQueries({ queryKey: ['initial-skill-roadmap'] }),
        queryClient.invalidateQueries({ queryKey: ['target-role-roadmap'] }),
      ]);
      toast.success("Target role saved successfully!");
      setEditingRole(false);
    } catch {
      toast.error("Could not save target role.");
    } finally {
      setSavingRole(false);
    }
  };

  const prefetchTab = useCallback(async (tabId: SkillEngineSubpage): Promise<void> => {
    const keys = PAGE_KEYS[tabId] || [];
    try {
      await Promise.allSettled(
        keys.map(key => {
          if (key === 'skill-engine-analysis') {
            return queryClient.prefetchQuery({ queryKey: ['skill-engine-analysis', 20], queryFn: () => skillEngineService.getSkillAnalysis(20), staleTime: 1000 * 60 * 5 });
          }
          if (key === 'skill-engine-test-history') {
            return queryClient.prefetchQuery({ queryKey: ['skill-engine-test-history', 30], queryFn: () => skillEngineService.getTestHistory(30), staleTime: 1000 * 60 * 5 });
          }
          if (key === 'role-catalog') {
            return queryClient.prefetchQuery({ queryKey: ['role-catalog'], queryFn: () => skillEngineService.getRoles(), staleTime: 1000 * 60 * 30 });
          }
          if (key === 'skill-gap-analysis') {
            return queryClient.prefetchQuery({ queryKey: [key], queryFn: () => skillEngineService.getGapAnalysis(), staleTime: 1000 * 60 * 10 });
          }
          if (key === 'target-role-roadmap') {
            return queryClient.prefetchQuery({ queryKey: [key], queryFn: () => skillEngineService.getTargetRoleRoadmap(), staleTime: 1000 * 60 * 10 });
          }
          if (key === 'initial-skill-roadmap') {
            return queryClient.prefetchQuery({ queryKey: [key], queryFn: () => skillEngineService.getRoadmap(), staleTime: 1000 * 60 * 10 });
          }
          if (key === 'skill-roadmap-tracks') {
            return queryClient.prefetchQuery({ queryKey: [key], queryFn: () => skillEngineService.getRoadmapTracks(), staleTime: 1000 * 60 * 5 });
          }
          if (key === 'test-meta') {
            return queryClient.prefetchQuery({ queryKey: [key], queryFn: () => skillEngineService.getTestMeta(), staleTime: 1000 * 60 * 10 });
          }
          return Promise.resolve();
        })
      );
    } catch { /* silent */ }
  }, [queryClient]);

  const handleTabClick = useCallback((tabId: SkillEngineSubpage): void => {
    prefetchTab(tabId);
    setActiveSubpage(tabId);
  }, [prefetchTab, setActiveSubpage]);

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25">
            <BrainCircuit className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span className="text-[#0F172A]">Skill Engine</span>
        </span>
      }
      subtitle="Assess, map, and verify your role-specific technical competencies and 50-mark benchmarks."
      breadcrumbs={[
        { label: "Career Development", href: "/dashboard" },
        { label: "Skill Engine", onClick: () => handleTabClick("overview") },
        ...(activeSubpage !== "overview"
          ? [
              {
                label:
                  activeSubpage === "test"
                    ? "Assessments"
                    : activeSubpage === "gaps"
                    ? "Skill Gaps"
                    : activeSubpage === "roadmap"
                    ? "Role Roadmap"
                    : "History",
              },
            ]
          : []),
      ]}
      showBreadcrumbHome
      backToOverview={
        activeSubpage !== "overview"
          ? { label: "Back to Skill Overview", onClick: () => handleTabClick("overview") }
          : null
      }
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          {editingRole ? (
            <form onSubmit={handleSaveRole} className="flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/95 backdrop-blur-md p-1 shadow-sm">
              <input
                type="text"
                required
                placeholder="e.g. Full-Stack Engineer"
                value={targetRoleInput}
                onChange={(e) => setTargetRoleInput(e.target.value)}
                aria-label="Target career role"
                className="w-40 sm:w-48 bg-transparent px-3.5 py-1 text-xs font-medium text-[#0F172A] focus:outline-none"
              />
              <Button
                type="submit"
                pill
                variant="gradient"
                size="xs"
                disabled={savingRole || !targetRoleInput.trim()}
              >
                <Check className="h-3 w-3" aria-hidden />
                {savingRole ? "Saving…" : "Save"}
              </Button>
              <button
                type="button"
                onClick={() => setEditingRole(false)}
                className="rounded-full px-2.5 py-1 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer transition-colors"
              >
                Cancel
              </button>
            </form>
          ) : (
            <Button
              type="button"
              pill
              variant="secondary"
              size="sm"
              onClick={() => {
                setTargetRoleInput(activeRoleLabel);
                setEditingRole(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5 text-[#4F46E5]" aria-hidden />
              <span className="truncate max-w-[160px]">{activeRoleLabel || "Set Target Role"}</span>
            </Button>
          )}
          <Button
            type="button"
            pill
            variant="gradient"
            size="sm"
            onClick={() => handleTabClick("test")}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Take Assessment
          </Button>
        </div>
      }
      tabs={<SkillEngineTabs activeSubpage={activeSubpage} onTabClick={handleTabClick} />}
    >
      <div className="flex-1 min-h-0 flex flex-col">
        {activeSubpage === 'test' && <TestSection onNavigateTo={handleTabClick} />}
        {activeSubpage === 'overview' && <SkillEngineAnalytics onNavigateTo={handleTabClick} />}
        {activeSubpage === 'gaps' && <GapSection onNavigateTo={handleTabClick} />}
        {activeSubpage === 'roadmap' && <RoadmapSection onNavigateTo={handleTabClick} />}
        {activeSubpage === 'history' && <TestHistoryLedger />}
      </div>

      {roleModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-[#11183F]/40 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md rounded-[20px] bg-[#FFFFFF] border border-[#E2E8F0] p-7 shadow-card-hover space-y-6">
            <div className="space-y-2 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F0FF] border border-[#DDD0FF] text-[#6D28D9]">
                <Sparkles className="h-6 w-6" />
              </div>
              <h2 className="text-xl font-bold text-[#11183F]">Set Your Target Role</h2>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Enter your desired target role to personalize Skill Engine assessments, gap analysis, and stage roadmaps.
              </p>
            </div>

            <form onSubmit={handleSaveRole} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#11183F] mb-1.5">Target Role</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Full Stack Developer, Data Scientist"
                  value={targetRoleInput}
                  onChange={(e) => setTargetRoleInput(e.target.value)}
                  className="w-full rounded-[10px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 focus:outline-none transition-colors"
                />
              </div>

              <Button
                type="submit"
                variant="gradient"
                disabled={savingRole || !targetRoleInput.trim()}
                className="w-full justify-center py-3"
              >
                <span>{savingRole ? "Saving Target Role..." : "Continue to Skill Engine"}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      )}
    </PageWrapper>
  );
}
