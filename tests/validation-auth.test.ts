import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  hashPassword,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import {
  createDocumentSchema,
  updateDocumentSchema,
  upsertShareSchema,
} from "@/lib/validation";
import { htmlToMarkdown } from "@/lib/export-markdown";

describe("auth & session tokens", () => {
  it("hashes and verifies passwords correctly", () => {
    const hash = hashPassword("password123");
    expect(hash).not.toContain("password123");
    expect(verifyPassword("password123", hash)).toBe(true);
    expect(verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("creates, verifies, and rejects tampered session tokens", () => {
    const token = createSessionToken({ id: "user-alice", email: "alice@ajaia.dev" });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("user-alice");
    expect(verified?.email).toBe("alice@ajaia.dev");

    const tampered = `${token.slice(0, -1)}${token.endsWith("a") ? "b" : "a"}`;
    expect(verifySessionToken(tampered)).toBeNull();
    expect(verifySessionToken("invalid")).toBeNull();
  });
});

describe("request validation schemas", () => {
  it("validates document creation and update payloads", () => {
    expect(createDocumentSchema.safeParse({ title: "Sprint Notes" }).success).toBe(true);
    expect(createDocumentSchema.safeParse({ title: "   " }).success).toBe(false);
    expect(updateDocumentSchema.safeParse({}).success).toBe(false);
    expect(updateDocumentSchema.safeParse({ title: "Renamed" }).success).toBe(true);
  });

  it("validates share requests", () => {
    expect(
      upsertShareSchema.safeParse({ email: "bob@ajaia.dev", role: "EDITOR" }).success
    ).toBe(true);
    expect(
      upsertShareSchema.safeParse({ email: "not-an-email", role: "VIEWER" }).success
    ).toBe(false);
    expect(
      upsertShareSchema.safeParse({ email: "bob@ajaia.dev", role: "ADMIN" }).success
    ).toBe(false);
  });
});

describe("markdown export", () => {
  it("converts rich-text HTML into readable Markdown", () => {
    const md = htmlToMarkdown(
      "Release Notes",
      "<h2>Highlights</h2><ul><li><strong>Fast</strong> editor</li><li>Clean <em>exports</em></li></ul>"
    );
    expect(md).toContain("# Release Notes");
    expect(md).toContain("## Highlights");
    expect(md).toContain("- **Fast** editor");
    expect(md).toContain("- Clean *exports*");
  });
});
