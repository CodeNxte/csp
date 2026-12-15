"use client";

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Upload, Download } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Dropdown } from '@/components/ui/Dropdown';

export interface ImportResult {
  added?: number;
  skipped?: number;
  [key: string]: unknown;
}

export const importJSON = async (key: string, data: unknown, opts: { replace?: boolean } = {}): Promise<ImportResult> => {
  const api = (await import('@/services/api')).default;
  const res = await api.post(`/api/admin/content/${key}/import`, { data, ...opts });
  return (res.data.data || res.data) as ImportResult;
};

export const exportJSON = async (key: string): Promise<string> => {
  const api = (await import('@/services/api')).default;
  const res = await api.get(`/api/admin/content/${key}/export`);
  return JSON.stringify(res.data.data || res.data, null, 2);
};

export const downloadJSON = async (key: string, filename?: string) => {
  const json = await exportJSON(key);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || `${key}.json`;
  a.click();
  URL.revokeObjectURL(url);
};
export { Modal };

/* Reusable pagination bar - mirrors server-side pagination UX */
export function Pagination({ page, pageSize, total, onPage }: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between gap-3 pt-3">
      <p className="text-xs text-slate-500 font-medium">
        Showing {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}
      </p>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-xl h-8 w-8 p-0 cursor-pointer">
          <ChevronLeft className="w-4 h-4" />
        </Button>
        {Array.from({ length: Math.min(pages, 5) }, (_, i) => {
          const p = Math.max(1, Math.min(pages - 4, page - 2)) + i;
          if (p > pages) return null;
          return (
            <button
              key={p}
              onClick={() => onPage(p)}
              className={`h-8 w-8 rounded-[10px] text-xs font-semibold transition-all cursor-pointer ${
                p === page
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#6D28D9] text-[#FFFFFF] shadow-xs'
                  : 'text-[#64748B] hover:bg-[#EFF6FF] hover:text-[#11183F]'
              }`}
            >
              {p}
            </button>
          );
        })}
        <Button variant="ghost" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-xl h-8 w-8 p-0 cursor-pointer">
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

/* Confirmation dialog for destructive actions */
export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmLabel = 'Delete' }: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={onClose} className="rounded-xl text-xs font-semibold">Cancel</Button>
          <Button variant="danger" size="sm" onClick={() => { onConfirm(); onClose(); }} className="rounded-xl text-xs font-semibold">{confirmLabel}</Button>
        </div>
      }
    >
      <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
    </Modal>
  );
}

/* Unified dropdown-first filter select used by all admin filter bars */
export function FilterSelect({ value = '', onChange, options, label }: {
  value?: string;
  onChange: (value: string) => void;
  options: readonly string[];
  label?: string;
}) {
  return (
    <Dropdown
      value={value}
      onChange={onChange}
      ariaLabel={label}
      options={[
        { value: '', label: `${label || 'Filter'}: All` },
        ...options.map((o) => ({ value: o, label: o })),
      ]}
    />
  );
}

/* Search input matching the admin style */
export function SearchInput({ value, onChange, placeholder = 'Search…', onSearch }: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onSearch?: () => void;
}) {
  return (
    <div className="relative flex-1 min-w-[200px]">
      <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg>
      <input
        type="text" value={value} onChange={(e) => { onChange(e.target.value); }}
        onKeyDown={(e) => { if (e.key === 'Enter') onSearch?.(); }}
        placeholder={placeholder}
        className="w-full h-10 bg-[#FFFFFF] border border-[#E2E8F0] rounded-[10px] pl-10 pr-3.5 py-2 text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 transition-all"
      />
    </div>
  );
}

import { DataFeedingPipelineModal } from '@/features/admin/AdminDashboard/components/DataFeedingPipelineModal';
export { DataFeedingPipelineModal };

/* ── JSON & CSV Data Feeding Pipeline ───────────────────────────────────── */
/**
 * Reusable Data Feeding toolbar + modal supporting both JSON and CSV
 * with Zod schema validation, live preview, starter templates, and export.
 */
export function JsonImportExport({ collectionKey, onImported, sampleLabel, sampleUrl }: {
  collectionKey: string;
  onImported?: () => void;
  sampleLabel?: string;
  sampleUrl?: string;
}) {
  const [showImport, setShowImport] = useState(false);

  const handleExport = () => downloadJSON(collectionKey, `${collectionKey}.json`);

  const downloadSample = () => {
    const targetKey = collectionKey;
    const url = sampleUrl || `/api/admin/content/${targetKey}/sample?download=true`;
    window.open(url, '_blank');
  };

  return (
    <>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={handleExport} title="Export as JSON">
          <Download className="w-4 h-4 mr-1.5 text-[#2563EB]" /> Export
        </Button>
        {(sampleUrl || collectionKey) && (
          <Button variant="secondary" size="sm" onClick={downloadSample} title="Download Sample Template">
            <Download className="w-4 h-4 mr-1.5 text-[#2563EB]" /> Sample
          </Button>
        )}
        <Button variant="gradient" size="sm" onClick={() => setShowImport(true)} title="Import from CSV or JSON">
          <Upload className="w-4 h-4 mr-1.5" /> Import Data
        </Button>
      </div>

      <DataFeedingPipelineModal
        open={showImport}
        onClose={() => setShowImport(false)}
        collectionKey={collectionKey}
        title={sampleLabel ? `Feed Data: ${sampleLabel}` : undefined}
        onSuccess={() => onImported?.()}
      />
    </>
  );
}
