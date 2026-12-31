import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db, ensureForeignKeys } from "@/db";
import { documents } from "@/db/schema";
import { requireApiUser } from "@/lib/auth";
import { getDocumentForUser, listAccessibleDocuments } from "@/lib/documents-service";
import { sanitizeDocumentHtml } from "@/lib/sanitize";
import { createDocumentSchema, formatZodError } from "@/lib/validation";

export async function GET(request: Request) {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const url = new URL(request.url);
    const filterParam = url.searchParams.get("filter");
    const filter =
      filterParam === "owned" || filterParam === "shared" ? filterParam : "all";
    const query = url.searchParams.get("q") ?? "";

    const list = await listAccessibleDocuments(auth.user.id, { filter, query });
    return NextResponse.json({ documents: list });
  } catch (err) {
    console.error("[GET /api/documents]", err);
    return NextResponse.json(
      { error: "Failed to load documents." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    await ensureForeignKeys();
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const parsed = createDocumentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: formatZodError(parsed.error) }, { status: 400 });
    }

    const now = Date.now();
    const id = `doc-${crypto.randomUUID()}`;
    const title = parsed.data.title || "Untitled document";
    const contentHtml = sanitizeDocumentHtml(parsed.data.contentHtml || "<p></p>");

    await db.insert(documents).values({
      id,
      title,
      contentHtml,
      ownerId: auth.user.id,
      sourceType: "blank",
      sourceFilename: null,
      createdAt: now,
      updatedAt: now,
    });

    const result = await getDocumentForUser(id, auth.user.id);
    if (result.status !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ document: result.document }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/documents]", err);
    return NextResponse.json(
      { error: "Failed to create document." },
      { status: 500 }
    );
  }
}
