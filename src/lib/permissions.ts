import type { DocumentRole, ShareRole } from "@/db/schema";

export function resolveDocumentRole(
  userId: string,
  ownerId: string,
  shares: ReadonlyArray<{ userId: string; role: ShareRole }>
): DocumentRole | null {
  if (ownerId === userId) return "OWNER";
  const match = shares.find((share) => share.userId === userId);
  return match ? match.role : null;
}

export function canReadDocument(role: DocumentRole | null): boolean {
  return role === "OWNER" || role === "EDITOR" || role === "VIEWER";
}

export function canEditContent(role: DocumentRole | null): boolean {
  return role === "OWNER" || role === "EDITOR";
}

export function canRenameDocument(role: DocumentRole | null): boolean {
  return role === "OWNER";
}

export function canManageShares(role: DocumentRole | null): boolean {
  return role === "OWNER";
}

export function canDeleteDocument(role: DocumentRole | null): boolean {
  return role === "OWNER";
}
