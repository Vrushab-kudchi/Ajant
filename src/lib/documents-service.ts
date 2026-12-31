import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { documents, documentShares, users, type ShareRole } from "@/db/schema";
import { resolveDocumentRole } from "./permissions";
import { stripHtmlToText } from "./sanitize";
import type {
  DocumentDetailDTO,
  DocumentListItemDTO,
  DocumentShareDTO,
  PublicUserDTO,
} from "./types";

function makeExcerpt(html: string): string {
  const text = stripHtmlToText(html);
  if (!text) return "Empty document";
  return text.length > 140 ? `${text.slice(0, 140).trimEnd()}…` : text;
}

const publicUserColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  avatarColor: users.avatarColor,
  createdAt: users.createdAt,
};

export async function listAccessibleDocuments(
  userId: string,
  options: { filter?: "all" | "owned" | "shared"; query?: string } = {}
): Promise<DocumentListItemDTO[]> {
  const filter = options.filter ?? "all";
  const query = (options.query ?? "").trim().toLowerCase();

  const ownedDocs = await db
    .select()
    .from(documents)
    .where(eq(documents.ownerId, userId));

  const sharedRows = await db
    .select({
      documentId: documentShares.documentId,
      role: documentShares.role,
    })
    .from(documentShares)
    .where(eq(documentShares.userId, userId));

  const sharedRoleByDoc = new Map<string, ShareRole>();
  for (const row of sharedRows) {
    sharedRoleByDoc.set(row.documentId, row.role);
  }

  const sharedIds = sharedRows
    .map((r) => r.documentId)
    .filter((id) => !ownedDocs.some((d) => d.id === id));

  const sharedDocs =
    sharedIds.length > 0
      ? await db.select().from(documents).where(inArray(documents.id, sharedIds))
      : [];

  let combined = [
    ...ownedDocs.map((doc) => ({ doc, myRole: "OWNER" as const })),
    ...sharedDocs.map((doc) => ({
      doc,
      myRole: sharedRoleByDoc.get(doc.id) ?? ("VIEWER" as const),
    })),
  ];

  if (filter === "owned") {
    combined = combined.filter((item) => item.myRole === "OWNER");
  } else if (filter === "shared") {
    combined = combined.filter((item) => item.myRole !== "OWNER");
  }

  if (query) {
    combined = combined.filter((item) => item.doc.title.toLowerCase().includes(query));
  }

  combined.sort((a, b) => b.doc.updatedAt - a.doc.updatedAt);

  if (combined.length === 0) return [];

  const ownerIds = [...new Set(combined.map((item) => item.doc.ownerId))];
  const docIds = combined.map((item) => item.doc.id);

  const ownerRows = await db
    .select(publicUserColumns)
    .from(users)
    .where(inArray(users.id, ownerIds));
  const ownerMap = new Map<string, PublicUserDTO>(ownerRows.map((u) => [u.id, u]));

  const allShareRows = await db
    .select({ documentId: documentShares.documentId })
    .from(documentShares)
    .where(inArray(documentShares.documentId, docIds));

  const shareCountMap = new Map<string, number>();
  for (const s of allShareRows) {
    shareCountMap.set(s.documentId, (shareCountMap.get(s.documentId) ?? 0) + 1);
  }

  return combined
    .map(({ doc, myRole }) => {
      const owner = ownerMap.get(doc.ownerId);
      if (!owner) return null;
      return {
        id: doc.id,
        title: doc.title,
        excerpt: makeExcerpt(doc.contentHtml),
        sourceType: doc.sourceType,
        sourceFilename: doc.sourceFilename,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
        ownerId: doc.ownerId,
        owner,
        myRole,
        collaboratorCount: shareCountMap.get(doc.id) ?? 0,
      };
    })
    .filter((item): item is DocumentListItemDTO => item !== null);
}

export async function getDocumentShares(documentId: string): Promise<DocumentShareDTO[]> {
  const rows = await db
    .select({
      id: documentShares.id,
      documentId: documentShares.documentId,
      userId: documentShares.userId,
      role: documentShares.role,
      createdAt: documentShares.createdAt,
      user: publicUserColumns,
    })
    .from(documentShares)
    .innerJoin(users, eq(documentShares.userId, users.id))
    .where(eq(documentShares.documentId, documentId))
    .orderBy(desc(documentShares.createdAt));

  return rows;
}

export async function getDocumentForUser(
  documentId: string,
  userId: string
): Promise<
  | { status: 200; document: DocumentDetailDTO }
  | { status: 404; error: string }
  | { status: 403; error: string }
> {
  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.id, documentId))
    .limit(1);

  const doc = rows[0];
  if (!doc) {
    return { status: 404, error: "Document not found." };
  }

  const shares = await getDocumentShares(documentId);
  const myRole = resolveDocumentRole(
    userId,
    doc.ownerId,
    shares.map((s) => ({ userId: s.userId, role: s.role }))
  );

  if (!myRole) {
    return { status: 403, error: "You do not have access to this document." };
  }

  const ownerRows = await db
    .select(publicUserColumns)
    .from(users)
    .where(eq(users.id, doc.ownerId))
    .limit(1);

  const owner = ownerRows[0];
  if (!owner) {
    return { status: 404, error: "Document owner not found." };
  }

  return {
    status: 200,
    document: {
      id: doc.id,
      title: doc.title,
      contentHtml: doc.contentHtml,
      sourceType: doc.sourceType,
      sourceFilename: doc.sourceFilename,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      ownerId: doc.ownerId,
      owner,
      myRole,
      shares: myRole === "OWNER" ? shares : [],
      collaboratorCount: shares.length,
    },
  };
}
