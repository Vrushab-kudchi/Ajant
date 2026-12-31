import type { DocumentRole, SourceType } from "@/db/schema";

export function RoleBadge({ role }: { role: DocumentRole }) {
  if (role === "OWNER") {
    return (
      <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
        Owner
      </span>
    );
  }
  if (role === "EDITOR") {
    return (
      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
        Editor
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
      Viewer
    </span>
  );
}

export function SourceBadge({ sourceType }: { sourceType: SourceType }) {
  if (sourceType === "blank") return null;
  return (
    <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
      .{sourceType}
    </span>
  );
}
