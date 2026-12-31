import Link from "next/link";
import { redirect } from "next/navigation";
import { Lock, FileQuestion, ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentForUser } from "@/lib/documents-service";
import { EditorClient } from "@/components/EditorClient";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const result = await getDocumentForUser(id, user.id);

  if (result.status !== 200) {
    const isForbidden = result.status === 403;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F8FC] px-4 text-center">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            {isForbidden ? <Lock className="h-6 w-6" /> : <FileQuestion className="h-6 w-6" />}
          </div>
          <h1 className="text-lg font-semibold text-slate-900">
            {isForbidden ? "Access denied" : "Document not found"}
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {isForbidden
              ? `You are signed in as ${user.name} (${user.email}) and do not have permission to view this document.`
              : "This document may have been deleted or the link may be incorrect."}
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to documents
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <EditorClient user={user} initialDocument={result.document} />;
}
