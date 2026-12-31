"use client";

import { useState, useRef, type DragEvent } from "react";
import { Upload, FileText, X, Loader2, AlertCircle } from "lucide-react";
import type { DocumentDetailDTO } from "@/lib/types";

const MAX_MB = 5;
const ACCEPTED_TYPES = [".txt", ".md", ".docx"];

export function ImportModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: (doc: DocumentDetailDTO) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function validateClientFile(file: File): string | null {
    const lower = file.name.toLowerCase();
    const validExt = ACCEPTED_TYPES.some((ext) => lower.endsWith(ext));
    if (!validExt) {
      return `Unsupported file type. Please upload a ${ACCEPTED_TYPES.join(", ")} file.`;
    }
    if (file.size === 0) {
      return "This file is empty. Choose a file with text content.";
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      return `File exceeds the ${MAX_MB} MB size limit.`;
    }
    return null;
  }

  function handleSelect(file: File | undefined) {
    if (!file) return;
    const validationErr = validateClientFile(file);
    if (validationErr) {
      setError(validationErr);
      setSelectedFile(null);
      return;
    }
    setError(null);
    setSelectedFile(file);
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragActive(false);
    handleSelect(e.dataTransfer.files?.[0]);
  }

  async function handleUpload() {
    if (!selectedFile) return;
    setUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const res = await fetch("/api/documents/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Import failed. Please try another file.");
        return;
      }

      setSelectedFile(null);
      onImported(data.document);
    } catch {
      setError("Network error while uploading file.");
    } finally {
      setUploading(false);
    }
  }

  function resetAndClose() {
    if (uploading) return;
    setSelectedFile(null);
    setError(null);
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 id="import-modal-title" className="text-base font-semibold text-slate-900">
              Import file as new document
            </h2>
            <p className="text-xs text-slate-500">
              Supported types: <strong className="font-medium text-slate-700">.txt, .md, .docx</strong> (max {MAX_MB} MB)
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition ${
              dragActive
                ? "border-blue-500 bg-blue-50"
                : "border-slate-200 bg-slate-50/60 hover:border-blue-300 hover:bg-blue-50/30"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="hidden"
              onChange={(e) => handleSelect(e.target.files?.[0])}
            />
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-blue-600 shadow-xs ring-1 ring-slate-200">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-slate-800">
              Drop a file here, or <span className="text-blue-600 underline">browse</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Text, Markdown, and Word (.docx) content is converted and sanitized into an editable doc.
            </p>
          </div>

          {selectedFile && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/60 px-3.5 py-2.5">
              <FileText className="h-4 w-4 shrink-0 text-blue-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{selectedFile.name}</p>
                <p className="text-xs text-slate-500">
                  {(selectedFile.size / 1024).toFixed(1)} KB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-600"
                aria-label="Remove selected file"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={resetAndClose}
            disabled={uploading}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!selectedFile || uploading}
            onClick={handleUpload}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
            {uploading ? "Importing…" : "Import document"}
          </button>
        </div>
      </div>
    </div>
  );
}
