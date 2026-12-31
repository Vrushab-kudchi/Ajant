import { describe, expect, it } from "vitest";
import {
  canDeleteDocument,
  canEditContent,
  canManageShares,
  canReadDocument,
  canRenameDocument,
  resolveDocumentRole,
} from "@/lib/permissions";

describe("document permissions", () => {
  const shares = [
    { userId: "user-bob", role: "EDITOR" as const },
    { userId: "user-carol", role: "VIEWER" as const },
  ];

  it("resolves owner, editor, viewer, and stranger roles accurately", () => {
    expect(resolveDocumentRole("user-alice", "user-alice", shares)).toBe("OWNER");
    expect(resolveDocumentRole("user-bob", "user-alice", shares)).toBe("EDITOR");
    expect(resolveDocumentRole("user-carol", "user-alice", shares)).toBe("VIEWER");
    expect(resolveDocumentRole("user-stranger", "user-alice", shares)).toBeNull();
  });

  it("allows full control only for owner", () => {
    expect(canReadDocument("OWNER")).toBe(true);
    expect(canEditContent("OWNER")).toBe(true);
    expect(canRenameDocument("OWNER")).toBe(true);
    expect(canManageShares("OWNER")).toBe(true);
    expect(canDeleteDocument("OWNER")).toBe(true);
  });

  it("allows content edits for editor but blocks rename, share, and delete", () => {
    expect(canReadDocument("EDITOR")).toBe(true);
    expect(canEditContent("EDITOR")).toBe(true);
    expect(canRenameDocument("EDITOR")).toBe(false);
    expect(canManageShares("EDITOR")).toBe(false);
    expect(canDeleteDocument("EDITOR")).toBe(false);
  });

  it("restricts viewer to read-only access", () => {
    expect(canReadDocument("VIEWER")).toBe(true);
    expect(canEditContent("VIEWER")).toBe(false);
    expect(canRenameDocument("VIEWER")).toBe(false);
    expect(canManageShares("VIEWER")).toBe(false);
    expect(canDeleteDocument("VIEWER")).toBe(false);
  });

  it("denies all actions when role is null", () => {
    expect(canReadDocument(null)).toBe(false);
    expect(canEditContent(null)).toBe(false);
    expect(canRenameDocument(null)).toBe(false);
    expect(canManageShares(null)).toBe(false);
    expect(canDeleteDocument(null)).toBe(false);
  });
});
