"use client";

import { useState, useRef, type ChangeEvent } from "react";
import toast from "react-hot-toast";
import {
  Upload, FileSpreadsheet, FileJson, CheckCircle2,
  AlertCircle, RefreshCw, Copy, FileText
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import {
  parseJsonOrCsv,
  STARTER_CSV_TEMPLATES,
  STARTER_JSON_TEMPLATES,
} from "@/lib/csv-parser";
import {
  validateFeedingRows,
  type FeedingValidationError,
} from "@/lib/validations/admin-data-feeding";
import { apiErrorMessage } from "@/lib/http";
import { copyToClipboard } from "@/lib/clipboard";

export interface DataFeedingPipelineModalProps {
  open: boolean;
  onClose: () => void;
  collectionKey: string;
  title?: string;
  onSuccess?: () => void;
}

export function DataFeedingPipelineModal({
  open,
  onClose,
  collectionKey,
  title,
  onSuccess,
}: DataFeedingPipelineModalProps) {
  const [activeTab, setActiveTab] = useState<"file" | "paste">("file");
  const [rawText, setRawText] = useState("");
  const [replace, setReplace] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileFormat, setFileFormat] = useState<"csv" | "json">("csv");
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errors, setErrors] = useState<FeedingValidationError[]>([]);
  const [previewRows, setPreviewRows] = useState<Record<string, unknown>[] | null>(null);
  const [parsedRows, setParsedRows] = useState<Record<string, unknown>[]>([]);
  const [totalParsed, setTotalParsed] = useState(0);
  const [validCount, setValidCount] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resetState = () => {
    setRawText("");
    setReplace(false);
    setFileName(null);
    setErrors([]);
    setPreviewRows(null);
    setParsedRows([]);
    setTotalParsed(0);
    setValidCount(0);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const isCsv = file.name.endsWith(".csv");
    setFileFormat(isCsv ? "csv" : "json");

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = typeof ev.target?.result === "string" ? ev.target.result : "";
      setRawText(text);
      runValidation(text);
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const runValidation = (textToValidate?: string) => {
    const text = (textToValidate ?? rawText).trim();
    if (!text) {
      toast.error("Please provide data via file upload or paste text");
      return false;
    }

    setValidating(true);
    try {
      const rows = parseJsonOrCsv(text, collectionKey);
      if (rows.length === 0) {
        setErrors([{ row: 0, field: "*", message: "No records found in input data" }]);
        setPreviewRows(null);
        setParsedRows([]);
        setTotalParsed(0);
        setValidCount(0);
        return false;
      }

      const report = validateFeedingRows(collectionKey, rows);
      setParsedRows(report.validatedRows as Record<string, unknown>[]);
      setTotalParsed(rows.length);
      setValidCount(report.validCount);
      setErrors(report.errors);
      setPreviewRows((report.validatedRows.slice(0, 3) as Record<string, unknown>[]) || rows.slice(0, 3));

      if (report.valid) {
        toast.success(`Validated ${report.validCount} records successfully!`);
      } else {
        toast.error(`Found ${report.errorCount} validation issues across ${rows.length} records`);
      }
      return report.valid || report.validCount > 0;
    } catch (err) {
      const msg = (err as Error).message || "Failed to parse data format";
      setErrors([{ row: 0, field: "*", message: msg }]);
      setPreviewRows(null);
      setParsedRows([]);
      setTotalParsed(0);
      setValidCount(0);
      toast.error(msg);
      return false;
    } finally {
      setValidating(false);
    }
  };

  const executeImport = async () => {
    if (parsedRows.length === 0) {
      const isValid = runValidation();
      if (!isValid) return;
    }

    setImporting(true);
    try {
      const api = (await import("@/services/api")).default;
      const res = await api.post(`/api/admin/content/${collectionKey}/import`, {
        data: parsedRows,
        replace,
      });

      const data = ((res.data?.data || res.data || {}) as Record<string, number | undefined>);
      const added = data.added ?? data.inserted ?? 0;
      const skipped = data.skipped ?? 0;
      const failed = data.failed ?? 0;

      toast.success(
        `Import complete: ${added} added${skipped ? `, ${skipped} skipped` : ""}${failed ? `, ${failed} failed` : ""}`
      );

      handleClose();
      onSuccess?.();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Bulk import failed"));
    } finally {
      setImporting(false);
    }
  };

  const downloadStarterCsv = () => {
    const template = STARTER_CSV_TEMPLATES[collectionKey] || `key,value\n"sample","data"`;
    const blob = new Blob([template], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${collectionKey}-starter-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Starter CSV template downloaded");
  };

  const downloadStarterJson = () => {
    const template = STARTER_JSON_TEMPLATES[collectionKey] || `[{"sample": "data"}]`;
    const blob = new Blob([template], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${collectionKey}-starter-template.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Starter JSON template downloaded");
  };

  const copyStarterCsv = async () => {
    const template = STARTER_CSV_TEMPLATES[collectionKey];
    if (!template) return toast.error("CSV template not available for this collection");
    const ok = await copyToClipboard(template);
    if (ok) toast.success("Starter CSV copied to clipboard");
    else toast.error("Could not copy the CSV template.");
  };

  const copyStarterJson = async () => {
    const template = STARTER_JSON_TEMPLATES[collectionKey];
    if (!template) return toast.error("JSON template not available for this collection");
    const ok = await copyToClipboard(template);
    if (ok) toast.success("Starter JSON copied to clipboard");
    else toast.error("Could not copy the JSON template.");
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title || `Data Feeding Pipeline: ${collectionKey}`}
      description="Clean, validated bulk data ingestion pipeline with CSV/JSON auto-detection and strict Zod validation."
      size="xl"
    >
      <div className="space-y-4">
        {/* Template Downloads & Helpers */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Starter Templates:</span>
            <Button variant="outline" size="sm" onClick={downloadStarterCsv} title="Download starter CSV template">
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-[#2563EB]" /> Starter .csv
            </Button>
            <Button variant="outline" size="sm" onClick={downloadStarterJson} title="Download starter JSON template">
              <FileJson className="w-3.5 h-3.5 mr-1.5 text-[#2563EB]" /> Starter .json
            </Button>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <button onClick={copyStarterCsv} className="hover:text-slate-900 hover:underline flex items-center gap-1">
              <Copy className="w-3 h-3" /> Copy CSV
            </button>
            <span>•</span>
            <button onClick={copyStarterJson} className="hover:text-slate-900 hover:underline flex items-center gap-1">
              <Copy className="w-3 h-3" /> Copy JSON
            </button>
          </div>
        </div>

        {/* Input Mode Selector */}
        <div className="flex border-b border-[#E2E8F0]">
          <button
            onClick={() => setActiveTab("file")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "file"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <Upload className="w-4 h-4" /> Upload CSV / JSON File
          </button>
          <button
            onClick={() => setActiveTab("paste")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "paste"
                ? "border-[#2563EB] text-[#2563EB]"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <FileText className="w-4 h-4" /> Direct Text Paste
          </button>
        </div>

        {/* Tab 1: File Upload */}
        {activeTab === "file" && (
          <div className="space-y-3">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#E2E8F0] hover:border-[#2563EB]/60 bg-slate-50/50 rounded-xl p-8 text-center cursor-pointer transition-all group"
            >
              <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[#2563EB] flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                <Upload className="w-6 h-6" />
              </div>
              <p className="text-sm font-medium text-slate-900 mb-1">
                {fileName ? fileName : "Click or drag & drop .csv or .json file here"}
              </p>
              <p className="text-xs text-slate-500">
                Supports UTF-8 CSV with quoted fields and standard JSON array format
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json,text/csv,application/json"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {fileName && (
              <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                <span>Selected file: <strong className="text-slate-900">{fileName}</strong></span>
                <span className="uppercase font-mono bg-slate-50/70 px-2 py-0.5 rounded border border-[#E2E8F0]">
                  {fileFormat}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Direct Text Paste */}
        {activeTab === "paste" && (
          <div className="space-y-2">
            <textarea
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setErrors([]);
                setPreviewRows(null);
                setParsedRows([]);
              }}
              rows={8}
              placeholder='Paste raw CSV or JSON array here... Example:&#10;question,optionA,optionB,optionC,optionD,correctAnswer&#10;"What is 2+2?","1","2","4","5","4"'
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 resize-y"
            />
            <div className="flex justify-between items-center text-xs text-slate-500">
              <span>Automatic format detection (CSV with headers or JSON array)</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => runValidation()}
                disabled={!rawText.trim() || validating}
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${validating ? "animate-spin" : ""}`} />
                Validate Syntax & Schema
              </Button>
            </div>
          </div>
        )}

        {/* Validation Status & Stats */}
        {totalParsed > 0 && (
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-[#FFFFFF] border border-[#E2E8F0] rounded-lg p-2.5 text-center">
              <span className="block text-xs text-slate-500">Total Records</span>
              <span className="text-lg font-bold text-slate-900">{totalParsed}</span>
            </div>
            <div className="bg-successHi/10 border border-successHi/20 rounded-lg p-2.5 text-center">
              <span className="block text-xs text-successHi">Valid Schema</span>
              <span className="text-lg font-bold text-successHi">{validCount}</span>
            </div>
            <div className="bg-dangerHi/10 border border-dangerHi/20 rounded-lg p-2.5 text-center">
              <span className="block text-xs text-dangerHi">Validation Errors</span>
              <span className="text-lg font-bold text-dangerHi">{errors.length}</span>
            </div>
          </div>
        )}

        {/* Validation Errors Table */}
        {errors.length > 0 && (
          <div className="rounded-xl bg-dangerHi/10 border border-dangerHi/30 p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-dangerHi mb-2">
              <AlertCircle className="w-4 h-4" />
              <span>Validation Issues ({errors.length}):</span>
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1 font-mono text-[11px]">
              {errors.map((err, i) => (
                <div key={i} className="flex gap-2 text-dangerHi border-b border-dangerHi/10 pb-1">
                  <span className="font-bold text-dangerHi">Row {err.row}:</span>
                  <span className="text-dangerHi">[{err.field}]</span>
                  <span>{err.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Live Preview Table */}
        {previewRows && previewRows.length > 0 && (
          <div className="rounded-xl bg-[#FFFFFF] border border-[#E2E8F0] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <CheckCircle2 className="w-4 h-4 text-successHi" />
                <span>Parsed Record Preview (First {previewRows.length} rows):</span>
              </div>
              <Badge color="accent" size="sm">Auto-mapped</Badge>
            </div>
            <pre className="text-[11px] font-mono text-slate-500 bg-slate-50/70 rounded-lg p-2.5 overflow-x-auto max-h-36">
              {JSON.stringify(previewRows, null, 2)}
            </pre>
          </div>
        )}

        {/* Replace Collection Toggle */}
        <div className="pt-1">
          <label className="flex items-center gap-2.5 text-xs text-slate-500 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={replace}
              onChange={(e) => setReplace(e.target.checked)}
              className="rounded border-[#E2E8F0] accent-accent w-4 h-4"
            />
            <span>
              <strong className="text-slate-900">Replace existing data:</strong> Clears the current {collectionKey} collection before importing (use caution).
            </span>
          </label>
        </div>

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
          <Button variant="secondary" size="sm" onClick={handleClose} disabled={importing}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={executeImport}
            disabled={(!rawText.trim() && parsedRows.length === 0) || importing}
            isLoading={importing}
          >
            <Upload className="w-4 h-4 mr-1.5" />
            {parsedRows.length > 0 ? `Import ${parsedRows.length} Valid Records` : "Validate & Import"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
