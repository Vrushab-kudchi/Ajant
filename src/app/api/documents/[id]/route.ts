import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, ensureForeignKeys } from "@/db";
import { documents } from "@/db/schema";
import { requireApiUser } from "@/lib/auth";
import { getDocumentForUser } from "@/lib/documents-service";
import { canDeleteDocument, canEditContent, canRenameDocument } from "@/lib/permissions";
import { sanitizeDocumentHtml } from "@/lib/sanitize";
import { formatZodError, updateDocumentSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const result = await getDocumentForUser(id, auth.user.id);
    if (result.status !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ document: result.document });
  } catch (err) {
    console.error("[GET /api/documents/[id]]", err);
    return NextResponse.json({ error: "Failed to load document." }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await ensureForeignKeys();
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const existing = await getDocumentForUser(id, auth.user.id);
    if (existing.status !== 200) {
      return NextResponse.json({ error: existing.error }, { status: existing.status });
    }

    const body = await request.json().catch(() => null);
    const parsed = updateDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const role = existing.document.myRole;
    if (parsed.data.title !== undefined && !canRenameDocument(role)) {
      return NextResponse.json(
        { error: "Only the document owner can rename this document." },
        { status: 403 }
      );
    }

    if (parsed.data.contentHtml !== undefined && !canEditContent(role)) {
      return NextResponse.json(
        { error: "You have view-only access to this document." },
        { status: 403 }
      );
    }

    const updates: Partial<typeof documents.$inferInsert> = {
      updatedAt: Date.now(),
    };

    if (parsed.data.title !== undefined) {
      updates.title = parsed.data.title;
    }
    if (parsed.data.contentHtml !== undefined) {
      updates.contentHtml = sanitizeDocumentHtml(parsed.data.contentHtml);
    }

    await db.update(documents).set(updates).where(eq(documents.id, id));

    const refreshed = await getDocumentForUser(id, auth.user.id);
    if (refreshed.status !== 200) {
      return NextResponse.json({ error: refreshed.error }, { status: refreshed.status });
    }

    return NextResponse.json({ document: refreshed.document });
  } catch (err) {
    console.error("[PATCH /api/documents/[id]]", err);
    return NextResponse.json({ error: "Failed to save document." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await ensureForeignKeys();
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const existing = await getDocumentForUser(id, auth.user.id);
    if (existing.status !== 200) {
      return NextResponse.json({ error: existing.error }, { status: existing.status });
    }

    if (!canDeleteDocument(existing.document.myRole)) {
      return NextResponse.json(
        { error: "Only the document owner can delete this document." },
        { status: 403 }
      );
    }

    await db.delete(documents).where(eq(documents.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/documents/[id]]", err);
    return NextResponse.json({ error: "Failed to delete document." }, { status: 500 });
  }
}
