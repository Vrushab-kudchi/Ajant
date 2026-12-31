import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db, ensureForeignKeys } from "@/db";
import { documents } from "@/db/schema";
import { requireApiUser } from "@/lib/auth";
import { getDocumentForUser } from "@/lib/documents-service";
import { ImportError, parseImportedFile } from "@/lib/importer";

export async function POST(request: Request) {
  try {
    await ensureForeignKeys();
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Expected a multipart file upload." },
        { status: 400 }
      );
    }

    const entry = formData.get("file");
    if (!(entry instanceof File)) {
      return NextResponse.json(
        { error: "Please select a .txt, .md, or .docx file to upload." },
        { status: 400 }
      );
    }

    const arrayBuffer = await entry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const imported = await parseImportedFile(entry.name, buffer);

    const now = Date.now();
    const id = `doc-${crypto.randomUUID()}`;

    await db.insert(documents).values({
      id,
      title: imported.title,
      contentHtml: imported.contentHtml,
      ownerId: auth.user.id,
      sourceType: imported.sourceType,
      sourceFilename: imported.sourceFilename,
      createdAt: now,
      updatedAt: now,
    });

    const result = await getDocumentForUser(id, auth.user.id);
    if (result.status !== 200) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ document: result.document }, { status: 201 });
  } catch (err) {
    if (err instanceof ImportError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("[POST /api/documents/import]", err);
    return NextResponse.json(
      { error: "Failed to import file. Please check the file and try again." },
      { status: 500 }
    );
  }
}
