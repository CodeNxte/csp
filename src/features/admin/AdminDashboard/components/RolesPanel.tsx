"use client";
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Power, Briefcase, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal, ConfirmDialog, SearchInput, JsonImportExport } from '@/features/admin/AdminDashboard/components/crmShared';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Input } from '@/components/ui/Input';
import { useContent } from '@/hooks/useContent';
import dataService from '@/services/data.service';
import { apiErrorMessage } from '@/lib/http';
import type { RoleContentItem, ExplorerTree } from '@/types';

type RoleForm = Pick<RoleContentItem, 'title' | 'category' | 'description' | 'experienceLevel' | 'normalSkills' | 'essentialSkills' | 'advancedSkills' | 'recommendedSkills' | 'tools' | 'coreTopics' | 'languages' | 'frameworks' | 'certifications' | 'status'>;

type EditingRole = number | 'new' | null;

const EMPTY: RoleForm = {
  title: '', category: 'General', description: '', experienceLevel: '',
  normalSkills: [], essentialSkills: [], advancedSkills: [], recommendedSkills: [],
  tools: [], coreTopics: [], languages: [], frameworks: [], certifications: [],
  status: 'active',
};

const SKILL_GROUPS: Array<{ key: 'essentialSkills' | 'recommendedSkills' | 'advancedSkills' | 'normalSkills'; label: string; color: 'accent' | 'green' | 'purple' | 'gray' }> = [
  { key: 'essentialSkills', label: 'Must Have (Evaluated)', color: 'accent' },
  { key: 'recommendedSkills', label: 'Good To Have (Evaluated)', color: 'green' },
  { key: 'advancedSkills', label: 'Advanced Skills (Guidance)', color: 'purple' },
  { key: 'normalSkills', label: 'Normal / General Skills', color: 'gray' },
];

function toggleIn(list: string[], val: string): string[] {
  return list.includes(val) ? list.filter((x) => x !== val) : [...list, val];
}

function textToList(v: string): string[] {
  return v.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
}

function listToText(v: unknown): string {
  return Array.isArray(v) ? v.map(String).filter(Boolean).join(', ') : '';
}

export default function RolesPanel() {
  const { data: items, loading, error, refresh, addItem, updateItem, deleteItem } = useContent<RoleContentItem>('roles');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<EditingRole>(null);
  const [form, setForm] = useState<RoleForm>(EMPTY);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [skillNames, setSkillNames] = useState<string[]>([]);
  const [viewing, setViewing] = useState<RoleContentItem | null>(null);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const skillsData = await dataService.getSkills() as ExplorerTree | null;
        const skills = skillsData
          ? Object.values(skillsData).flatMap((cat) => (cat?.topics ? Object.keys(cat.topics) : []))
          : [];
        setSkillNames(skills);
      } catch (err) {
        console.error('Failed to load skill options:', err);
      }
    };
    void loadOptions();
  }, []);

  const filtered = items.filter((r) => r.title.toLowerCase().includes(search.toLowerCase()));

  const save = async () => {
    if (!form.title.trim()) return toast.error('Role title is required');
    if (busy || editing === null) return;
    setBusy(true);
    try {
      if (editing === 'new') {
        await addItem({ ...form, title: form.title.trim() });
        toast.success('Career role created');
      } else {
        await updateItem(editing, { ...form, title: form.title.trim() });
        toast.success('Role updated');
      }
      setEditing(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save role'));
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (r: RoleContentItem) => {
    try {
      await updateItem(r.id, { status: r.status === 'active' ? 'inactive' : 'active' });
      toast.success(r.status === 'active' ? 'Role deactivated' : 'Role activated');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not update role'));
    }
  };

  const doDelete = async () => {
    if (busy || confirmId === null) return;
    setBusy(true);
    try {
      await deleteItem(confirmId);
      toast.success('Role deleted');
      setConfirmId(null);
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Delete failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Role Management"
        subtitle={`${items.length} career roles · roles are the single source of truth for skills`}
        action={
          <div className="flex gap-2">
            <JsonImportExport collectionKey="roles" onImported={() => refresh()} sampleLabel="each record needs title + skills split by group (essentialSkills, advancedSkills, recommendedSkills, normalSkills) + tools[]" />
            <Button size="sm" onClick={() => { setForm(EMPTY); setEditing('new'); }}><Plus className="w-4 h-4" /> Add Role</Button>
          </div>
        }
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Search roles…" />

      {error && (
        <div className="flex flex-col gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
          <p className="text-xs text-slate-500">{error}</p>
          <button type="button" onClick={() => refresh()} className="text-xs font-semibold text-[#2563EB] hover:underline">
            Retry
          </button>
        </div>
      )}

      {loading && filtered.length === 0 ? (
        <GlobalLoader variant="section" label="Loading roles…" />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((r) => (
            <Card key={r.id} hover>
              <CardContent className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">{r.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{r.description}</p>
                  </div>
                  <Badge color={r.status === 'active' ? 'green' : 'gray'} dot size="sm">{r.status}</Badge>
                </div>
                <div className="flex flex-wrap gap-3">
                  {SKILL_GROUPS.map((g) => {
                    const vals = (r[g.key] ?? []) as string[];
                    return vals.length > 0 ? (
                      <div key={g.key}>
                        <p className="text-[10px] font-semibold uppercase text-slate-500 mb-1">{g.label}</p>
                        <div className="flex flex-wrap gap-1">
                          {vals.slice(0, 5).map((s) => <Badge key={s} color={g.color} size="xs">{s}</Badge>)}
                          {vals.length > 5 && <Badge color="gray" size="xs">+{vals.length - 5} more</Badge>}
                        </div>
                      </div>
                    ) : null;
                  })}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Briefcase className="w-3.5 h-3.5" /> {(r.users ?? 0).toLocaleString()} learners
                  </span>
                  <span className="flex gap-1">
                    <Button variant="ghost" size="sm" title="View details" onClick={() => setViewing(r)}>
                      <Briefcase className="w-4 h-4 text-[#2563EB]" />
                    </Button>
                    <Button variant="ghost" size="sm" title={r.status === 'active' ? 'Deactivate' : 'Activate'}
                      onClick={() => toggleStatus(r)}>
                      <Power className={`w-4 h-4 ${r.status === 'active' ? 'text-warning' : 'text-success'}`} />
                    </Button>
                    <Button variant="ghost" size="sm" title="Edit" onClick={() => {
                      setForm({
                        title: r.title, category: r.category || 'General', description: r.description || '',
                        experienceLevel: r.experienceLevel || '',
                        normalSkills: [...(r.normalSkills || [])], essentialSkills: [...(r.essentialSkills || [])],
                        advancedSkills: [...(r.advancedSkills || [])], recommendedSkills: [...(r.recommendedSkills || [])],
                        tools: [...(r.tools || [])], coreTopics: [...(r.coreTopics || [])],
                        languages: [...(r.languages || [])], frameworks: [...(r.frameworks || [])],
                        certifications: [...(r.certifications || [])], status: r.status || 'active',
                      });
                      setEditing(r.id);
                    }}><Pencil className="w-4 h-4 text-warning" /></Button>
                    <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(r.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && !loading && (
            <div className="md:col-span-2 xl:col-span-3">
              <EmptyState
                icon={Briefcase}
                title="No roles match the search"
                description="Try a different role title, or create a new career role."
              />
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add career role' : 'Edit career role'} size="xl"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)} disabled={busy}>Cancel</Button><Button size="sm" onClick={save} disabled={busy} isLoading={busy}>Save</Button></div>}>
        <div className="space-y-4 max-h-[70vh] overflow-y-auto">
          <Input label="Role title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Full Stack Developer" />
          <Input label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <Input label="Experience level" value={form.experienceLevel} onChange={(e) => setForm({ ...form, experienceLevel: e.target.value })} placeholder="e.g. Entry, Mid, Senior" />

          {SKILL_GROUPS.map((g) => (
            <div key={g.key}>
              <p className="text-sm font-medium text-slate-900 mb-1.5">{g.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {skillNames.map((s) => (
                  <button
                    key={s}
                    onClick={() => setForm((f) => ({ ...f, [g.key]: toggleIn(f[g.key], s) }))}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                      form[g.key].includes(s) ? 'border-[#2563EB] bg-[#EFF6FF] text-[#2563EB] text-[#2563EB]' : 'border-[#E2E8F0] bg-[#FFFFFF] text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <Input
                label={`${g.label} (text)`}
                value={listToText(form[g.key])}
                onChange={(e) => setForm((f) => ({ ...f, [g.key]: textToList(e.target.value) }))}
                helperText="Comma or semicolon separated"
              />
            </div>
          ))}

          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="Tools" value={listToText(form.tools)} onChange={(e) => setForm({ ...form, tools: textToList(e.target.value) })} helperText="Comma separated" />
            <Input label="Core topics" value={listToText(form.coreTopics)} onChange={(e) => setForm({ ...form, coreTopics: textToList(e.target.value) })} helperText="Comma separated" />
            <Input label="Languages" value={listToText(form.languages)} onChange={(e) => setForm({ ...form, languages: textToList(e.target.value) })} helperText="Comma separated" />
            <Input label="Frameworks" value={listToText(form.frameworks)} onChange={(e) => setForm({ ...form, frameworks: textToList(e.target.value) })} helperText="Comma separated" />
            <Input label="Certifications" value={listToText(form.certifications)} onChange={(e) => setForm({ ...form, certifications: textToList(e.target.value) })} helperText="Comma separated" />
          </div>
        </div>
      </Modal>

      {/* Full-screen Detail Drawer */}
      <Modal
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing?.title || 'Role details'}
        description={viewing ? `${viewing.category || 'General'} · ${viewing.experienceLevel || 'No level set'}` : ''}
        size="xl"
      >
        {viewing && (
          <div className="space-y-4 max-h-[70vh] overflow-y-auto">
            {viewing.description && <p className="text-sm text-textSecondary">{viewing.description}</p>}
            {SKILL_GROUPS.map((g) => {
              const vals = (viewing[g.key] ?? []) as string[];
              if (!vals.length) return null;
              return (
                <div key={g.key}>
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1.5">{g.label} · {vals.length}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {vals.map((s) => <Badge key={s} color={g.color} size="sm">{s}</Badge>)}
                  </div>
                </div>
              );
            })}
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              {viewing.tools && viewing.tools.length > 0 && (
                <div><p className="text-[11px] font-bold uppercase text-slate-500 mb-1">Tools</p><p className="text-xs text-textSecondary">{viewing.tools.join(', ')}</p></div>
              )}
              {viewing.coreTopics && viewing.coreTopics.length > 0 && (
                <div><p className="text-[11px] font-bold uppercase text-slate-500 mb-1">Core Topics</p><p className="text-xs text-textSecondary">{viewing.coreTopics.join(', ')}</p></div>
              )}
              {viewing.languages && viewing.languages.length > 0 && (
                <div><p className="text-[11px] font-bold uppercase text-slate-500 mb-1">Languages</p><p className="text-xs text-textSecondary">{viewing.languages.join(', ')}</p></div>
              )}
              {viewing.frameworks && viewing.frameworks.length > 0 && (
                <div><p className="text-[11px] font-bold uppercase text-slate-500 mb-1">Frameworks</p><p className="text-xs text-textSecondary">{viewing.frameworks.join(', ')}</p></div>
              )}
              {viewing.certifications && viewing.certifications.length > 0 && (
                <div><p className="text-[11px] font-bold uppercase text-slate-500 mb-1">Certifications</p><p className="text-xs text-textSecondary">{viewing.certifications.join(', ')}</p></div>
              )}
            </div>
          </div>
        )}
        <div className="flex justify-end pt-4 border-t">
          <Button variant="secondary" size="sm" onClick={() => setViewing(null)}>
            <X className="w-4 h-4" /> Close
          </Button>
        </div>
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDelete} title="Delete role?" message="Learners targeting this role will need to choose a new one. Consider deactivating instead." />
    </div>
  );
}
