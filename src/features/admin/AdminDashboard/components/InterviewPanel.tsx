"use client";
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, Mic, Eye, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Tabs } from '@/components/ui/Tabs';
import { Modal, ConfirmDialog, Pagination, FilterSelect, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import { CreativityAIModal } from '@/features/admin/AdminDashboard/components/CreativityAIModal';
import { Input } from '@/components/ui/Input';
import { useContent } from '@/hooks/useContent';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { DataState } from '@/components/shared/DataState';
import type { ContentItem } from '@/types';

export interface BankGroupItem extends ContentItem {
  category: string;
  icon?: string;
  questions: string[];
  status?: string;
  role?: string;
  difficulty?: string;
  kind?: string;
}

export interface SessionQuestionItem extends ContentItem {
  text?: string;
  question?: string;
}

/* Interview Studio content - now fetched from backend API */
const BANK_CATEGORIES = ['Behavioral', 'Technical', 'HR & Culture'];

const PAGE_SIZE = 8;
export default function InterviewPanel() {
  const { data: bank, loading: bankLoading, error: bankError, refresh: refreshBank, addItem: addBankItem, updateItem: updateBankItem, deleteItem: deleteBankItem } = useContent<BankGroupItem>('interviewBank');
  const { data: rawSession, loading: sessionLoading, error: sessionError, refresh: refreshSession, addItem: addSessionItem, updateItem: updateSessionItem, deleteItem: deleteSessionItem } = useContent<SessionQuestionItem>('interviewSession');
  const [tab, setTab] = useState('bank');
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<number | 'new' | null>(null);
  const [form, setForm] = useState({ category: 'Behavioral', icon: '🎯', questionsText: '' });
  const [sessionEditing, setSessionEditing] = useState<{ id?: number | string; i: number | 'new'; text: string } | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [viewing, setViewing] = useState<BankGroupItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  const session: string[] = useMemo(() => {
    return (rawSession as unknown[]).map((item) => {
      if (typeof item === 'string') return item;
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        return String(rec.text || rec.question || '');
      }
      return '';
    }).filter(Boolean);
  }, [rawSession]);

  const filtered = useMemo(() => {
    let out = bank.filter((g) => (g.questions || []).some((q) => q.toLowerCase().includes(search.toLowerCase())));
    if (cat) out = out.filter((g) => g.category === cat);
    return out;
  }, [bank, search, cat]);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (bankLoading || sessionLoading) {
    return <GlobalLoader variant="section" label="Loading interview content…" />;
  }
  if (bankError || sessionError) {
    return <DataState isError errorTitle="Could not load interview content" onRetry={() => { refreshBank(); refreshSession(); }} />;
  }

  // ── Session question editor ────────────────────────────────────────────
  const saveSession = async () => {
    if (!sessionEditing || !sessionEditing.text.trim()) return toast.error('Question text is required');
    if (busy) return;
    setBusy(true);
    try {
      if (sessionEditing.i === 'new') {
        await addSessionItem({ text: sessionEditing.text.trim() });
        toast.success('Session question added');
      } else {
        await updateSessionItem(sessionEditing.id as number, { text: sessionEditing.text.trim() });
        toast.success('Session question updated');
      }
      setSessionEditing(null);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Could not save session question');
    } finally {
      setBusy(false);
    }
  };
  const removeSessionQ = async (id: number) => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteSessionItem(id);
      toast.success('Session question removed');
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Delete failed');
    } finally {
      setBusy(false);
    }
  };

  // ── Question bank CRUD ─────────────────────────────────────────────────
  const openAddBank = () => { setForm({ category: 'Behavioral', icon: '🗣️', questionsText: '' }); setEditing('new'); };
  const openEditBank = (g: BankGroupItem) => { setForm({ category: g.category, icon: g.icon ?? '', questionsText: String((g.questions || []).join('\n')) }); setEditing(g.id); };
   const saveBank = async () => {
    const qs = form.questionsText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (qs.length < 1) return toast.error('Add at least one question (one per line)');
    if (busy) return;
    setBusy(true);
    try {
      if (editing === 'new') {
        await addBankItem({ category: form.category, icon: form.icon, questions: qs, status: 'active' });
        toast.success('Question category added');
      } else {
        await updateBankItem(editing as number, { category: form.category, icon: form.icon, questions: qs });
        toast.success('Question category updated');
      }
      setEditing(null);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Could not save category');
    } finally {
      setBusy(false);
    }
  };

  const doDeleteBank = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await deleteBankItem(confirmId as number);
      toast.success('Category deleted');
      setConfirmId(null);
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Delete failed');
    } finally {
      setBusy(false);
    }
  };
return (
    <div className="space-y-6">
      <SectionHeader
        title="Interview Studio"
        subtitle="Manage AI session questions and question banks powered by the Interview Studio."
        icon={Mic}
action={
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowAiModal(true)}
                className="border-primary/40 text-primary hover:bg-primary/10"
              >
                <Sparkles className="w-4 h-4 mr-1 text-primary" /> Creativity AI
              </Button>
              {tab === 'bank'
                ? <Button gradient onClick={openAddBank}><Plus className="w-4 h-4" /> Add Category</Button>
                : <Button gradient onClick={() => setSessionEditing({ i: 'new', text: '' })}><Plus className="w-4 h-4" /> Add Session Question</Button>}
            </div>
          }
      />

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-1 shadow-card">
        <Tabs
          tabs={[
            { id: 'bank', label: 'Question Bank' },
            { id: 'session', label: 'AI Session Questions' },
          ]}
          active={tab}
          onChange={setTab}
          variant="underline"
        />
      </div>

      {tab === 'session' ? (
        <Card>
          <CardContent className="p-4 space-y-2">
            {session.map((q, i) => (
              <div key={i} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50/70 border border-slate-200/60">
                <p className="text-sm text-slate-900 flex-1"><span className="font-bold text-slate-500 mr-2">{i + 1}.</span>{q}</p>
                <div className="flex items-center gap-1 shrink-0">
                  <Button variant="ghost" size="sm" onClick={() => setSessionEditing({ i, text: q })}><Pencil className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => removeSessionQ(i)}><Trash2 className="w-4 h-4 text-error" /></Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 py-1">
            <SearchInput value={search} onChange={setSearch} placeholder="Search questions…" />
            <FilterSelect label="Category" value={cat} onChange={setCat} options={BANK_CATEGORIES} />
          </div>
          <Card>
            <CardContent className="p-0 divide-y divide-border/50">
              {paged.map((g) => (
                <div key={g.id} className="flex items-start justify-between gap-3 p-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge color="purple">{g.category}</Badge>
                      <Badge color={g.status === 'active' ? 'green' : 'gray'} size="xs">{g.status}</Badge>
                      <span className="text-xs text-slate-500">{g.questions.length} questions</span>
                    </div>
                    <p className="text-sm text-slate-900 line-clamp-2">{g.questions[0]}{g.questions.length > 1 ? ' …' : ''}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="sm" title="View" onClick={() => setViewing(g)}><Eye className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" title="Edit" onClick={() => openEditBank(g)}><Pencil className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" title="Delete" onClick={() => setConfirmId(g.id)}><Trash2 className="w-4 h-4 text-error" /></Button>
                  </div>
                </div>
              ))}
            </CardContent>
            <Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />
          </Card>
        </>
      )}
{/* Session question edit modal */}
      <Modal open={!!sessionEditing} onClose={() => setSessionEditing(null)} title={sessionEditing?.i === 'new' ? 'Add session question' : 'Edit session question'} size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setSessionEditing(null)}>Cancel</Button><Button size="sm" onClick={saveSession}>Save</Button></div>}>
        <Input label="Question" required value={sessionEditing?.text || ''} onChange={(e) => setSessionEditing((s) => s ? { ...s, text: e.target.value } : s)} />
      </Modal>

      {/* Question bank edit modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add question category' : 'Edit question category'}
        description="Questions: one per line. The AI picks from these banks during practice." size="lg"
        footer={<div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setEditing(null)}>Cancel</Button><Button size="sm" onClick={saveBank}>Save</Button></div>}>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-900">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20">
              {BANK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <Input label="Icon (emoji)" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} />
          <div className="sm:col-span-2"><Input label="Questions (one per line)" required value={form.questionsText} onChange={(e) => setForm({ ...form, questionsText: e.target.value })} /></div>
        </div>
      </Modal>

      {/* View category modal */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing ? `${viewing.category} questions` : ''}>
        {viewing && (
          <ol className="space-y-2 text-sm text-slate-900 list-decimal list-inside">
            {viewing.questions.map((q, i) => <li key={i}>{q}</li>)}
          </ol>
        )}
      </Modal>

      <ConfirmDialog open={confirmId !== null} onClose={() => setConfirmId(null)} onConfirm={doDeleteBank} title="Delete category?" message="All questions in this category will be removed from the bank." />

      <CreativityAIModal
        open={showAiModal}
        onClose={() => setShowAiModal(false)}
        contentType="interview_questions"
        title="Generate Interview Questions with Creativity AI"
        onCommitted={() => { refreshBank(); refreshSession(); }}
      />
    </div>
  );
}