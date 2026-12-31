"use client";

import { useState, useEffect, type FormEvent } from "react";
import { X, Link2, Check, Loader2, Trash2, UserPlus, AlertCircle } from "lucide-react";
import type { ShareRole } from "@/db/schema";
import { getInitials } from "@/lib/format";
import type { DocumentShareDTO, PublicUserDTO } from "@/lib/types";

export function ShareModal({
  open,
  documentId,
  documentTitle,
  owner,
  isOwner,
  initialShares,
  onClose,
  onSharesChanged,
}: {
  open: boolean;
  documentId: string;
  documentTitle: string;
  owner: PublicUserDTO;
  isOwner: boolean;
  initialShares?: DocumentShareDTO[];
  onClose: () => void;
  onSharesChanged?: (shares: DocumentShareDTO[]) => void;
}) {
  const [shares, setShares] = useState<DocumentShareDTO[]>(initialShares ?? []);
  const [directory, setDirectory] = useState<PublicUserDTO[]>([]);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("EDITOR");
  const [submitting, setSubmitting] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !isOwner) return;
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      fetch(`/api/documents/${documentId}/shares`).then((r) => r.json()),
      fetch("/api/users").then((r) => r.json()),
    ])
      .then(([shareRes, usersRes]) => {
        if (!active) return;
        if (Array.isArray(shareRes.shares)) {
          setShares(shareRes.shares);
        }
        if (Array.isArray(usersRes.users)) {
          setDirectory(usersRes.users);
        }
      })
      .catch(() => {
        if (active) setError("Could not load collaborator settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, documentId, isOwner]);

  if (!open) return null;

  const sharedUserIds = new Set(shares.map((s) => s.userId));
  const suggestions = directory.filter((u) => !sharedUserIds.has(u.id));

  async function handleGrant(targetEmail: string, targetRole: ShareRole) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, role: targetRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not share this document.");
        return;
      }
      setShares(data.shares);
      onSharesChanged?.(data.shares);
      setEmail("");
    } catch {
      setError("Network error while sharing document.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    void handleGrant(email.trim(), role);
  }

  async function handleRoleChange(userId: string, nextRole: ShareRole) {
    setError(null);
    setBusyUserId(userId);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to update role.");
        return;
      }
      setShares(data.shares);
      onSharesChanged?.(data.shares);
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleRevoke(userId: string) {
    setError(null);
    setBusyUserId(userId);
    try {
      const res = await fetch(`/api/documents/${documentId}/shares/${userId}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to remove collaborator.");
        return;
      }
      setShares(data.shares);
      onSharesChanged?.(data.shares);
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleCopyLink() {
    const link = `${window.location.origin}/docs/${documentId}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy link automatically.");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="min-w-0 pr-4">
            <h2
              id="share-modal-title"
              className="truncate text-base font-semibold text-slate-900"
            >
              Share &ldquo;{documentTitle}&rdquo;
            </h2>
            <p className="text-xs text-slate-500">
              {isOwner
                ? "Grant teammates view or edit access."
                : "Only the document owner can modify sharing settings."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {isOwner && (
            <form onSubmit={handleSubmit} className="space-y-2.5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter teammate email (e.g., bob@ajaia.dev)"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as ShareRole)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-700 outline-none focus:border-blue-500"
                  aria-label="Access role"
                >
                  <option value="EDITOR">Editor</option>
                  <option value="VIEWER">Viewer</option>
                </select>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  Share
                </button>
              </div>

              {suggestions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[11px] font-medium text-slate-400">Quick add:</span>
                  {suggestions.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleGrant(u.email, role)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: u.avatarColor }}
                      />
                      {u.name}
                    </button>
                  ))}
                </div>
              )}
            </form>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              People with access
            </p>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {/* Owner row */}
              <li className="flex items-center gap-3 px-3.5 py-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: owner.avatarColor }}
                >
                  {getInitials(owner.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{owner.name}</p>
                  <p className="truncate text-xs text-slate-500">{owner.email}</p>
                </div>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                  Owner
                </span>
              </li>

              {loading && (
                <li className="flex items-center justify-center gap-2 py-4 text-xs text-slate-400">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading collaborators…
                </li>
              )}

              {isOwner &&
                !loading &&
                shares.map((share) => (
                  <li key={share.id} className="flex items-center gap-3 px-3.5 py-3">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                      style={{ backgroundColor: share.user.avatarColor }}
                    >
                      {getInitials(share.user.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {share.user.name}
                      </p>
                      <p className="truncate text-xs text-slate-500">{share.user.email}</p>
                    </div>
                    <select
                      value={share.role}
                      disabled={busyUserId === share.userId}
                      onChange={(e) =>
                        handleRoleChange(share.userId, e.target.value as ShareRole)
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 disabled:opacity-50"
                      aria-label={`Change role for ${share.user.name}`}
                    >
                      <option value="EDITOR">Editor</option>
                      <option value="VIEWER">Viewer</option>
                    </select>
                    <button
                      type="button"
                      disabled={busyUserId === share.userId}
                      onClick={() => handleRevoke(share.userId)}
                      className="rounded-md p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      aria-label={`Remove ${share.user.name}`}
                      title="Remove access"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}

              {isOwner && !loading && shares.length === 0 && (
                <li className="px-3.5 py-4 text-center text-xs text-slate-400">
                  Private to you. Add a teammate above to collaborate.
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Link copied
              </>
            ) : (
              <>
                <Link2 className="h-4 w-4" />
                Copy link
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
