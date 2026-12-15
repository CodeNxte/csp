"use client";

import { useEffect } from "react";
import { Copy, FileSearch, Info, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import toast from "react-hot-toast";
import type { PreviewData } from "../types";
import { copyToClipboard } from "@/lib/clipboard";

export interface AtsPreviewModalProps {
  data: PreviewData;
  onClose: () => void;
}

export function AtsPreviewModal({ data, onClose }: AtsPreviewModalProps) {
  // Lock body scroll when modal opens, restore on close
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(data.text);
    if (ok) toast.success("Parsed text copied to clipboard");
    else toast.error("Could not copy - please copy the text manually.");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white/95 backdrop-blur-md border border-indigo-100 rounded-[20px] shadow-[0_20px_50px_rgba(30,41,59,0.2)] w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-indigo-100/70 bg-white/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white flex items-center justify-center shrink-0 shadow-sm">
              <FileSearch className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#0F172A]">Parsed Resume Text Preview</h3>
              <p className="text-[11px] text-[#64748B]">
                {data.fileName} &bull; {data.wordCount} words &bull; {data.characters} characters &bull; {data.lineCount} lines
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="xs"
            onClick={onClose}
            className="text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 rounded-full p-2 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Modal Explanation Notice */}
        <div className="px-5 py-3 bg-indigo-50/75 border-b border-indigo-100/70 text-[11px] text-indigo-800 flex items-center gap-2.5">
          <Info className="w-4 h-4 text-[#4F46E5] shrink-0" />
          <span>
            This verbatim plain text is what applicant tracking systems extract and index. Check that all sections, dates, and contact details appear cleanly.
          </span>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-indigo-50/25">
          <pre className="font-mono text-xs text-[#0F172A] whitespace-pre-wrap leading-relaxed select-text p-4 bg-white rounded-2xl border border-indigo-100/80 shadow-2xs">
            {data.text}
          </pre>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between p-4 border-t border-indigo-100/70 bg-white/90">
          <Button
            variant="secondary"
            size="xs"
            onClick={handleCopy}
          >
            <Copy className="w-3.5 h-3.5" /> Copy Extracted Text
          </Button>
          <Button
            variant="gradient"
            size="xs"
            onClick={onClose}
          >
            Done Previewing
          </Button>
        </div>
      </div>
    </div>
  );
}
