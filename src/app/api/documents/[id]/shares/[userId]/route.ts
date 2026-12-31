import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, ensureForeignKeys } from "@/db";
import { documentShares } from "@/db/schema";
import { requireApiUser } from "@/lib/auth";
import { getDocumentForUser, getDocumentShares } from "@/lib/documents-service";
import { canManageShares } from "@/lib/permissions";
import { formatZodError, updateShareRoleSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string; userId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    await ensureForeignKeys();
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id, userId } = await context.params;
    const existing = await getDocumentForUser(id, auth.user.id);
    if (existing.status !== 200) {
      return NextResponse.json({ error: existing.error }, { status: existing.status });
    }

    if (!canManageShares(existing.document.myRole)) {
      return NextResponse.json(
        { error: "Only the document owner can update permissions." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = updateShareRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const shareRows = await db
      .select()
      .from(documentShares)
      .where(and(eq(documentShares.documentId, id), eq(documentShares.userId, userId)))
      .limit(1);

    if (!shareRows[0]) {
      return NextResponse.json({ error: "Collaborator not found." }, { status: 404 });
    }

    await db
      .update(documentShares)
      .set({ role: parsed.data.role })
      .where(eq(documentShares.id, shareRows[0].id));

    const shares = await getDocumentShares(id);
    return NextResponse.json({ shares });
  } catch (err) {
    console.error("[PATCH /api/documents/[id]/shares/[userId]]", err);
    return NextResponse.json({ error: "Failed to update permission." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    await ensureForeignKeys();
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id, userId } = await context.params;
    const existing = await getDocumentForUser(id, auth.user.id);
    if (existing.status !== 200) {
      return NextResponse.json({ error: existing.error }, { status: existing.status });
    }

    if (!canManageShares(existing.document.myRole)) {
      return NextResponse.json(
        { error: "Only the document owner can remove collaborators." },
        { status: 403 }
      );
    }

    const shareRows = await db
      .select()
      .from(documentShares)
      .where(and(eq(documentShares.documentId, id), eq(documentShares.userId, userId)))
      .limit(1);

    if (!shareRows[0]) {
      return NextResponse.json({ error: "Collaborator not found." }, { status: 404 });
    }

    await db.delete(documentShares).where(eq(documentShares.id, shareRows[0].id));
    const shares = await getDocumentShares(id);
    return NextResponse.json({ ok: true, shares });
  } catch (err) {
    console.error("[DELETE /api/documents/[id]/shares/[userId]]", err);
    return NextResponse.json({ error: "Failed to remove collaborator." }, { status: 500 });
  }
}
