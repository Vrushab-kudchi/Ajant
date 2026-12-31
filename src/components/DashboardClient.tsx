"use client";

import { useState, useCallback, useMemo, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Upload,
  Search,
  FileText,
  Users,
  Pencil,
  Trash2,
  Share2,
  Loader2,
  FolderOpen,
} from "lucide-react";
import { BrandMark, UserMenu } from "./AppHeader";
import { RoleBadge, SourceBadge } from "./RoleBadge";
import { ImportModal } from "./ImportModal";
import { ShareModal } from "./ShareModal";
import { Toast, type ToastMessage } from "./Toast";
import { formatRelativeTime, getInitials } from "@/lib/format";
import type { DocumentListItemDTO, PublicUserDTO } from "@/lib/types";

type FilterTab = "all" | "owned" | "shared";

export function DashboardClient({
  user,
  initialDocuments,
}: {
  user: PublicUserDTO;
  initialDocuments: DocumentListItemDTO[];
}) {
  const router = useRouter();
  const [docs, setDocs] = useState<DocumentListItemDTO[]>(initialDocuments);
  const [tab, setTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<DocumentListItemDTO | null>(null);
  const [renameTarget, setRenameTarget] = useState<DocumentListItemDTO | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentListItemDTO | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((kind: "success" | "error", text: string) => {
    setToast({ id: Date.now(), kind, text });
  }, []);

  const refreshDocuments = useCallback(async () => {
    try {
      const res = await fetch("/api/documents?filter=all", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      if (Array.isArray(data.documents)) {
        setDocs(data.documents);
      }
    } catch {
      notify("error", "Could not refresh document list.");
    }
  }, [router, notify]);

  const counts = useMemo(() => {
    const owned = docs.filter((d) => d.myRole === "OWNER").length;
    const shared = docs.filter((d) => d.myRole !== "OWNER").length;
    return { all: docs.length, owned, shared };
  }, [docs]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return docs.filter((doc) => {
      if (tab === "owned" && doc.myRole !== "OWNER") return false;
      if (tab === "shared" && doc.myRole === "OWNER") return false;
      if (q && !doc.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [docs, tab, search]);

  async function handleCreate() {
    setCreating(true);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled document" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data.error || "Failed to create document.");
        return;
      }
      router.push(`/docs/${data.document.id}`);
    } catch {
      notify("error", "Network error while creating document.");
    } finally {
      setCreating(false);
    }
  }

  async function handleRenameSubmit(e: FormEvent) {
    e.preventDefault();
    if (!renameTarget) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      notify("error", "Document title cannot be empty.");
      return;
    }
    setRenaming(true);
    try {
      const res = await fetch(`/api/documents/${renameTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data.error || "Could not rename document.");
        return;
      }
      setDocs((prev) =>
        prev.map((d) =>
          d.id === renameTarget.id
            ? { ...d, title: data.document.title, updatedAt: data.document.updatedAt }
            : d
        )
      );
      setRenameTarget(null);
      notify("success", "Document renamed.");
    } finally {
      setRenaming(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/documents/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify("error", data.error || "Could not delete document.");
        return;
      }
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setDeleteTarget(null);
      notify("success", "Document deleted.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8FC]">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandMark />

          <div className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search documents by title…"
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pl-9 pr-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <UserMenu
            user={user}
            onAfterSwitch={() => {
              window.location.href = "/";
            }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Documents</h1>
            <p className="mt-1 text-sm text-slate-500">
              Create, import, and collaborate on rich-text docs with clear ownership.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-slate-500" />
              Import file
            </button>
            <button
              type="button"
              disabled={creating}
              onClick={handleCreate}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              New document
            </button>
          </div>
        </div>

        {/* Mobile search */}
        <div className="relative mb-4 md:hidden">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents…"
            className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-4 text-sm outline-none focus:border-blue-400"
          />
        </div>

        {/* Ownership filter tabs */}
        <div className="mb-5 flex items-center gap-1 border-b border-slate-200">
          {(
            [
              { id: "all", label: "All documents", count: counts.all },
              { id: "owned", label: "Owned by me", count: counts.owned },
              { id: "shared", label: "Shared with me", count: counts.shared },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium transition ${
                  active ? "text-blue-700" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {item.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    active
                      ? "bg-blue-100 text-blue-700"
                      : "bg-slate-200/70 text-slate-600"
                  }`}
                >
                  {item.count}
                </span>
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-blue-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Document list */}
        {filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <FolderOpen className="h-6 w-6" />
            </div>
            <h2 className="text-base font-semibold text-slate-800">
              {search.trim()
                ? "No matching documents"
                : tab === "shared"
                ? "Nothing shared with you yet"
                : "No documents yet"}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {search.trim()
                ? "Try a different search term or clear your filter."
                : tab === "shared"
                ? "When another teammate shares a document with you, it will appear here with your role."
                : "Create a blank document or import a .txt, .md, or .docx file to get started."}
            </p>
            {!search.trim() && tab !== "shared" && (
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setImportOpen(true)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Import file
                </button>
                <button
                  type="button"
                  onClick={handleCreate}
                  className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  New document
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.1fr)_100px_120px_120px] items-center gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-400 sm:grid">
              <span>Document</span>
              <span>Owner</span>
              <span>Access</span>
              <span>Updated</span>
              <span className="text-right">Actions</span>
            </div>

            <ul className="divide-y divide-slate-100">
              {filteredDocs.map((doc) => {
                const isOwner = doc.myRole === "OWNER";
                return (
                  <li
                    key={doc.id}
                    className="group grid grid-cols-1 items-center gap-3 px-5 py-3.5 transition hover:bg-slate-50/70 sm:grid-cols-[minmax(0,2.2fr)_minmax(0,1.1fr)_100px_120px_120px] sm:gap-4"
                  >
                    {/* Title + excerpt */}
                    <Link href={`/docs/${doc.id}`} className="flex min-w-0 items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-100 transition group-hover:bg-blue-600 group-hover:text-white">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                            {doc.title}
                          </span>
                          <SourceBadge sourceType={doc.sourceType} />
                          {doc.collaboratorCount > 0 && (
                            <span
                              title={`Shared with ${doc.collaboratorCount} collaborator${
                                doc.collaboratorCount === 1 ? "" : "s"
                              }`}
                              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400"
                            >
                              <Users className="h-3 w-3" />
                              {doc.collaboratorCount}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">{doc.excerpt}</p>
                      </div>
                    </Link>

                    {/* Owner */}
                    <div className="flex items-center gap-2 pl-12 sm:pl-0">
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                        style={{ backgroundColor: doc.owner.avatarColor }}
                      >
                        {getInitials(doc.owner.name)}
                      </span>
                      <span className="truncate text-xs font-medium text-slate-700">
                        {isOwner ? "You" : doc.owner.name}
                      </span>
                    </div>

                    {/* Access role */}
                    <div className="pl-12 sm:pl-0">
                      <RoleBadge role={doc.myRole} />
                    </div>

                    {/* Updated */}
                    <div className="hidden text-xs text-slate-500 sm:block">
                      {formatRelativeTime(doc.updatedAt)}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setShareTarget(doc)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-blue-50 hover:text-blue-600"
                        title={isOwner ? "Share" : "View owner info"}
                        aria-label={`Share ${doc.title}`}
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                      {isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setRenameTarget(doc);
                              setRenameValue(doc.title);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                            title="Rename"
                            aria-label={`Rename ${doc.title}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                            title="Delete"
                            aria-label={`Delete ${doc.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </main>

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={(doc) => {
          setImportOpen(false);
          router.push(`/docs/${doc.id}`);
        }}
      />

      {shareTarget && (
        <ShareModal
          open={Boolean(shareTarget)}
          documentId={shareTarget.id}
          documentTitle={shareTarget.title}
          owner={shareTarget.owner}
          isOwner={shareTarget.myRole === "OWNER"}
          onClose={() => setShareTarget(null)}
          onSharesChanged={(shares) => {
            setDocs((prev) =>
              prev.map((d) =>
                d.id === shareTarget.id ? { ...d, collaboratorCount: shares.length } : d
              )
            );
            void refreshDocuments();
          }}
        />
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRenameSubmit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <h2 className="text-base font-semibold text-slate-900">Rename document</h2>
            <input
              type="text"
              autoFocus
              maxLength={120}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={renaming}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {renaming && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="text-base font-semibold text-slate-900">Delete document?</h2>
            <p className="mt-2 text-sm text-slate-500">
              <strong className="text-slate-800">&ldquo;{deleteTarget.title}&rdquo;</strong> and all
              its sharing permissions will be permanently deleted.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteConfirm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
