"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import {
  ArrowLeft,
  Check,
  CloudOff,
  Loader2,
  Lock,
  Share2,
  Download,
  Printer,
  FileCode2,
  Save,
  Users,
} from "lucide-react";
import { UserMenu } from "./AppHeader";
import { EditorToolbar } from "./EditorToolbar";
import { RoleBadge, SourceBadge } from "./RoleBadge";
import { ShareModal } from "./ShareModal";
import { Toast, type ToastMessage } from "./Toast";
import { canEditContent, canRenameDocument } from "@/lib/permissions";
import { formatAbsoluteTime } from "@/lib/format";
import { htmlToMarkdown } from "@/lib/export-markdown";
import type { DocumentDetailDTO, PublicUserDTO } from "@/lib/types";

type SaveStatus = "saved" | "unsaved" | "saving" | "error";

export function EditorClient({
  user,
  initialDocument,
}: {
  user: PublicUserDTO;
  initialDocument: DocumentDetailDTO;
}) {
  const [doc, setDoc] = useState<DocumentDetailDTO>(initialDocument);
  const [title, setTitle] = useState(initialDocument.title);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [lastSavedAt, setLastSavedAt] = useState<number>(initialDocument.updatedAt);
  const [shareOpen, setShareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const exportRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestHtmlRef = useRef<string>(initialDocument.contentHtml);
  const lastSavedHtmlRef = useRef<string>(initialDocument.contentHtml);
  const savingRef = useRef(false);
  const pendingSaveRef = useRef(false);

  const isOwner = doc.myRole === "OWNER";
  const canEdit = canEditContent(doc.myRole);
  const canRename = canRenameDocument(doc.myRole);

  const notify = useCallback((kind: "success" | "error", text: string) => {
    setToast({ id: Date.now(), kind, text });
  }, []);

  const persistContent = useCallback(
    async (htmlToSave: string) => {
      if (!canEdit) return;
      if (htmlToSave === lastSavedHtmlRef.current) {
        setSaveStatus("saved");
        return;
      }

      if (savingRef.current) {
        pendingSaveRef.current = true;
        return;
      }

      savingRef.current = true;
      setSaveStatus("saving");

      try {
        const res = await fetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentHtml: htmlToSave }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setSaveStatus("error");
          notify("error", data.error || "Failed to save changes.");
          return;
        }

        lastSavedHtmlRef.current = htmlToSave;
        setLastSavedAt(data.document.updatedAt);
        setDoc((prev) => ({
          ...prev,
          updatedAt: data.document.updatedAt,
        }));

        if (latestHtmlRef.current === htmlToSave) {
          setSaveStatus("saved");
        } else {
          setSaveStatus("unsaved");
        }
      } catch {
        setSaveStatus("error");
        notify("error", "Network error — your changes have not been saved yet.");
      } finally {
        savingRef.current = false;
        if (pendingSaveRef.current) {
          pendingSaveRef.current = false;
          void persistContent(latestHtmlRef.current);
        }
      }
    },
    [canEdit, doc.id, notify]
  );

  const editor = useEditor({
    immediatelyRender: false,
    editable: canEdit,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Placeholder.configure({
        placeholder: canEdit
          ? "Start writing your document…"
          : "This document is empty.",
      }),
    ],
    content: initialDocument.contentHtml,
    editorProps: {
      attributes: {
        class: "ajaia-editor",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (!canEdit) return;
      const html = ed.getHTML();
      latestHtmlRef.current = html;
      setSaveStatus("unsaved");

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        void persistContent(html);
      }, 800);
    },
  });

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  // Warn before closing tab with unsaved changes
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (saveStatus === "unsaved" || saveStatus === "saving" || saveStatus === "error") {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [saveStatus]);

  // Cmd/Ctrl+S manual save shortcut
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!canEdit) return;
        if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
        void persistContent(latestHtmlRef.current);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canEdit, persistContent]);

  // Close export popover on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function commitTitle() {
    if (!canRename) return;
    const trimmed = title.trim();
    if (!trimmed) {
      setTitle(doc.title);
      notify("error", "Document title cannot be empty.");
      return;
    }
    if (trimmed === doc.title) return;

    setSaveStatus("saving");
    try {
      const res = await fetch(`/api/documents/${doc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTitle(doc.title);
        setSaveStatus("error");
        notify("error", data.error || "Could not rename document.");
        return;
      }
      setDoc((prev) => ({
        ...prev,
        title: data.document.title,
        updatedAt: data.document.updatedAt,
      }));
      setTitle(data.document.title);
      setLastSavedAt(data.document.updatedAt);
      setSaveStatus(latestHtmlRef.current === lastSavedHtmlRef.current ? "saved" : "unsaved");
    } catch {
      setTitle(doc.title);
      setSaveStatus("error");
      notify("error", "Network error while renaming document.");
    }
  }

  function handleDownloadMarkdown() {
    const html = editor ? editor.getHTML() : latestHtmlRef.current;
    const md = htmlToMarkdown(title, html);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const safeName =
      title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "document";
    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeName}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExportOpen(false);
    notify("success", "Exported as Markdown (.md).");
  }

  function handlePrintPdf() {
    setExportOpen(false);
    setTimeout(() => window.print(), 60);
  }

  return (
    <div className="min-h-screen bg-[#F6F8FC]">
      {/* Sticky top app bar */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Link
              href="/"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              title="Back to documents"
              aria-label="Back to documents"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {canRename ? (
                  <input
                    type="text"
                    value={title}
                    maxLength={120}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={commitTitle}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.currentTarget.blur();
                      } else if (e.key === "Escape") {
                        setTitle(doc.title);
                        e.currentTarget.blur();
                      }
                    }}
                    aria-label="Document title"
                    className="w-full max-w-md truncate rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-base font-semibold text-slate-900 outline-none transition hover:border-slate-200 focus:border-blue-400 focus:bg-white"
                  />
                ) : (
                  <h1 className="truncate px-1 text-base font-semibold text-slate-900">
                    {title}
                  </h1>
                )}
                <RoleBadge role={doc.myRole} />
                <SourceBadge sourceType={doc.sourceType} />
              </div>

              <div className="flex items-center gap-3 px-1.5 text-xs text-slate-500">
                {!canEdit ? (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Lock className="h-3 w-3" />
                    View only · owned by {doc.owner.name}
                  </span>
                ) : saveStatus === "saving" ? (
                  <span className="inline-flex items-center gap-1 text-blue-600">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Saving…
                  </span>
                ) : saveStatus === "unsaved" ? (
                  <span className="text-amber-600">Unsaved changes…</span>
                ) : saveStatus === "error" ? (
                  <button
                    type="button"
                    onClick={() => void persistContent(latestHtmlRef.current)}
                    className="inline-flex items-center gap-1 font-medium text-red-600 underline"
                  >
                    <CloudOff className="h-3 w-3" />
                    Save failed — Retry
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Check className="h-3 w-3 text-emerald-600" />
                    Saved · {formatAbsoluteTime(lastSavedAt)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
                  void persistContent(latestHtmlRef.current);
                }}
                disabled={saveStatus === "saving" || saveStatus === "saved"}
                className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:inline-flex"
                title="Save now (Ctrl/Cmd+S)"
              >
                <Save className="h-3.5 w-3.5" />
                Save
              </button>
            )}

            {/* Export menu */}
            <div ref={exportRef} className="relative">
              <button
                type="button"
                onClick={() => setExportOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                title="Export document"
              >
                <Download className="h-4 w-4 text-slate-500" />
                <span className="hidden sm:inline">Export</span>
              </button>
              {exportOpen && (
                <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <FileCode2 className="h-4 w-4 text-slate-400" />
                    Download Markdown (.md)
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintPdf}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-4 w-4 text-slate-400" />
                    Print / Save as PDF
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700"
            >
              <Share2 className="h-4 w-4" />
              Share
              {doc.collaboratorCount > 0 && (
                <span className="ml-0.5 inline-flex items-center gap-0.5 rounded-full bg-white/20 px-1.5 py-0.2 text-[11px] font-semibold">
                  <Users className="h-2.5 w-2.5" />
                  {doc.collaboratorCount}
                </span>
              )}
            </button>

            <UserMenu
              user={user}
              onAfterSwitch={() => {
                window.location.href = `/docs/${doc.id}`;
              }}
            />
          </div>
        </div>
      </header>

      {/* Formatting toolbar (only shown when editable) */}
      {canEdit && <EditorToolbar editor={editor} />}

      {/* Read-only notice banner for viewers */}
      {!canEdit && (
        <div className="no-print mx-auto mt-5 max-w-[816px] px-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 shadow-xs">
            <Lock className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              You have <strong>view-only</strong> access to this document. Ask{" "}
              <strong>{doc.owner.name}</strong> ({doc.owner.email}) for Editor access to make
              changes.
            </span>
          </div>
        </div>
      )}

      {/* Document paper canvas */}
      <main className="mx-auto max-w-[816px] px-4 py-6 sm:py-8">
        <article className="print-sheet rounded-2xl border border-slate-200 bg-white px-8 py-10 shadow-sm sm:px-14 sm:py-14">
          <EditorContent editor={editor} />
        </article>
        {doc.sourceFilename && (
          <p className="no-print mt-3 text-center text-xs text-slate-400">
            Imported from <span className="font-medium text-slate-500">{doc.sourceFilename}</span>
          </p>
        )}
      </main>

      <ShareModal
        open={shareOpen}
        documentId={doc.id}
        documentTitle={title}
        owner={doc.owner}
        isOwner={isOwner}
        initialShares={doc.shares}
        onClose={() => setShareOpen(false)}
        onSharesChanged={(shares) => {
          setDoc((prev) => ({
            ...prev,
            shares,
            collaboratorCount: shares.length,
          }));
        }}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
