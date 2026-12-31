import { describe, expect, it } from "vitest";
import {
  deriveTitleFromFilename,
  ImportError,
  MAX_IMPORT_BYTES,
  parseImportedFile,
  validateImportMeta,
} from "@/lib/importer";
import { sanitizeDocumentHtml } from "@/lib/sanitize";

describe("file importer", () => {
  it("derives readable titles from uploaded filenames", () => {
    expect(deriveTitleFromFilename("q1_product-roadmap.md")).toBe("q1 product roadmap");
    expect(deriveTitleFromFilename("Meeting  Notes.txt")).toBe("Meeting Notes");
  });

  it("rejects unsupported extensions, empty files, and oversize uploads", () => {
    expect(() => validateImportMeta("notes.pdf", 100)).toThrow(ImportError);
    expect(() => validateImportMeta("empty.txt", 0)).toThrow(ImportError);
    expect(() => validateImportMeta("huge.md", MAX_IMPORT_BYTES + 1)).toThrow(ImportError);
  });

  it("parses plain text files and escapes HTML tags safely", async () => {
    const buffer = Buffer.from("Hello team\nLine two\n\n<script>alert(1)</script> safe text");
    const doc = await parseImportedFile("team-note.txt", buffer);

    expect(doc.title).toBe("team note");
    expect(doc.sourceType).toBe("txt");
    expect(doc.contentHtml).toContain("<p>Hello team<br />Line two</p>");
    expect(doc.contentHtml).not.toContain("<script>");
    expect(doc.contentHtml).toContain("&lt;script&gt;");
  });

  it("parses markdown files and strips unsafe XSS payloads", async () => {
    const md = `# Launch Plan\n\n**Bold** item\n\n- One\n- Two\n\n<img src=x onerror=alert(1) />\n<script>window.evil=true</script>`;
    const doc = await parseImportedFile("launch_plan.md", Buffer.from(md));

    expect(doc.title).toBe("launch plan");
    expect(doc.sourceType).toBe("md");
    expect(doc.contentHtml).toContain("<h1>Launch Plan</h1>");
    expect(doc.contentHtml).toContain("<strong>Bold</strong>");
    expect(doc.contentHtml).toContain("<li>One</li>");
    expect(doc.contentHtml).not.toContain("<script>");
    expect(doc.contentHtml).not.toContain("onerror");
  });

  it("fails gracefully on corrupt .docx files", async () => {
    await expect(
      parseImportedFile("broken.docx", Buffer.from("not a real zip archive"))
    ).rejects.toThrow(/valid, unencrypted Word document/i);
  });

  it("sanitizes unsafe links and tags in editor HTML", () => {
    const dirty = `<p onclick="hack()">Hi <a href="javascript:alert(1)">bad</a> <a href="https://example.com">good</a></p><iframe src="https://evil.test"></iframe>`;
    const clean = sanitizeDocumentHtml(dirty);

    expect(clean).not.toContain("onclick");
    expect(clean).not.toContain("javascript:");
    expect(clean).not.toContain("<iframe");
    expect(clean).toContain('href="https://example.com"');
    expect(clean).toContain('rel="noopener noreferrer"');
  });
});
