import path from "node:path";
import { marked } from "marked";
import mammoth from "mammoth";
import type { SourceType } from "@/db/schema";
import { sanitizeDocumentHtml, stripHtmlToText } from "./sanitize";
import { MAX_DOCUMENT_TITLE_LENGTH } from "./validation";

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5 MB
export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".docx"] as const;
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

export class ImportError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ImportError";
    this.status = status;
  }
}

export interface ImportedDocument {
  title: string;
  contentHtml: string;
  sourceType: Exclude<SourceType, "blank">;
  sourceFilename: string;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function getExtension(filename: string): string {
  return path.extname(filename).toLowerCase();
}

export function deriveTitleFromFilename(filename: string): string {
  const base = path.basename(filename, path.extname(filename));
  const cleaned = base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return "Imported Document";
  return cleaned.slice(0, MAX_DOCUMENT_TITLE_LENGTH);
}

export function validateImportMeta(filename: string, byteSize: number): SupportedExtension {
  const trimmedName = filename.trim();
  if (!trimmedName) {
    throw new ImportError(400, "Please choose a file to upload.");
  }

  const ext = getExtension(trimmedName);
  if (!SUPPORTED_EXTENSIONS.includes(ext as SupportedExtension)) {
    throw new ImportError(
      400,
      `Unsupported file type "${ext || "unknown"}". Supported types: ${SUPPORTED_EXTENSIONS.join(", ")}.`
    );
  }

  if (byteSize <= 0) {
    throw new ImportError(422, "The uploaded file is empty.");
  }

  if (byteSize > MAX_IMPORT_BYTES) {
    throw new ImportError(413, "File exceeds the 5 MB upload limit.");
  }

  return ext as SupportedExtension;
}

function plainTextToHtml(text: string): string {
  const normalized = text.replace(/\r\n?/g, "\n").trim();
  if (!normalized) return "";
  const paragraphs = normalized.split(/\n{2,}/);
  return paragraphs
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br />")}</p>`)
    .join("");
}

export async function parseImportedFile(
  filename: string,
  buffer: Buffer
): Promise<ImportedDocument> {
  const ext = validateImportMeta(filename, buffer.byteLength);
  const title = deriveTitleFromFilename(filename);
  const safeFilename = path.basename(filename).slice(0, 200);

  let rawHtml = "";
  let sourceType: Exclude<SourceType, "blank">;

  if (ext === ".txt") {
    sourceType = "txt";
    rawHtml = plainTextToHtml(buffer.toString("utf8"));
  } else if (ext === ".md") {
    sourceType = "md";
    const markdown = buffer.toString("utf8");
    rawHtml = await marked.parse(markdown, { gfm: true, breaks: true, async: true });
  } else {
    sourceType = "docx";
    try {
      const result = await mammoth.convertToHtml({ buffer });
      rawHtml = result.value;
    } catch {
      throw new ImportError(
        422,
        "Could not read this .docx file. Make sure it is a valid, unencrypted Word document."
      );
    }
  }

  const sanitized = sanitizeDocumentHtml(rawHtml);
  const textContent = stripHtmlToText(sanitized);
  if (!textContent) {
    throw new ImportError(422, "No readable text was found in the uploaded file.");
  }

  return {
    title,
    contentHtml: sanitized,
    sourceType,
    sourceFilename: safeFilename,
  };
}
