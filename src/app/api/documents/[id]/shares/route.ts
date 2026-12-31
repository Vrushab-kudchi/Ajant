import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, ensureForeignKeys } from "@/db";
import { documentShares, users } from "@/db/schema";
import { requireApiUser } from "@/lib/auth";
import { getDocumentForUser, getDocumentShares } from "@/lib/documents-service";
import { canManageShares } from "@/lib/permissions";
import { formatZodError, upsertShareSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const existing = await getDocumentForUser(id, auth.user.id);
    if (existing.status !== 200) {
      return NextResponse.json({ error: existing.error }, { status: existing.status });
    }

    if (!canManageShares(existing.document.myRole)) {
      return NextResponse.json(
        { error: "Only the document owner can manage sharing." },
        { status: 403 }
      );
    }

    return NextResponse.json({ shares: existing.document.shares });
  } catch (err) {
    console.error("[GET /api/documents/[id]/shares]", err);
    return NextResponse.json({ error: "Failed to load collaborators." }, { status: 500 });
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    await ensureForeignKeys();
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const { id } = await context.params;
    const existing = await getDocumentForUser(id, auth.user.id);
    if (existing.status !== 200) {
      return NextResponse.json({ error: existing.error }, { status: existing.status });
    }

    if (!canManageShares(existing.document.myRole)) {
      return NextResponse.json(
        { error: "Only the document owner can share this document." },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = upsertShareSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const targetEmail = parsed.data.email.toLowerCase();
    const targetRows = await db
      .select()
      .from(users)
      .where(eq(users.email, targetEmail))
      .limit(1);

    const targetUser = targetRows[0];
    if (!targetUser) {
      return NextResponse.json(
        { error: `No account found for ${targetEmail}. Try a seeded user like bob@ajaia.dev or carol@ajaia.dev.` },
        { status: 404 }
      );
    }

    if (targetUser.id === existing.document.ownerId) {
      return NextResponse.json(
        { error: "You already own this document." },
        { status: 400 }
      );
    }

    const existingShare = await db
      .select()
      .from(documentShares)
      .where(
        and(
          eq(documentShares.documentId, id),
          eq(documentShares.userId, targetUser.id)
        )
      )
      .limit(1);

    if (existingShare[0]) {
      await db
        .update(documentShares)
        .set({ role: parsed.data.role })
        .where(eq(documentShares.id, existingShare[0].id));
    } else {
      await db.insert(documentShares).values({
        id: `share-${crypto.randomUUID()}`,
        documentId: id,
        userId: targetUser.id,
        role: parsed.data.role,
        createdAt: Date.now(),
      });
    }

    const shares = await getDocumentShares(id);
    return NextResponse.json({ shares }, { status: existingShare[0] ? 200 : 201 });
  } catch (err) {
    console.error("[POST /api/documents/[id]/shares]", err);
    return NextResponse.json({ error: "Failed to share document." }, { status: 500 });
  }
}
