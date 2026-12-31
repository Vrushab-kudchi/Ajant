import { z } from "zod";
import { SHARE_ROLES } from "@/db/schema";

export const MAX_DOCUMENT_TITLE_LENGTH = 120;
export const MAX_DOCUMENT_HTML_LENGTH = 500_000;

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const createDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Document title cannot be empty.")
    .max(MAX_DOCUMENT_TITLE_LENGTH, `Title must be ${MAX_DOCUMENT_TITLE_LENGTH} characters or fewer.`)
    .optional(),
  contentHtml: z.string().max(MAX_DOCUMENT_HTML_LENGTH).optional(),
});

export const updateDocumentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Document title cannot be empty.")
      .max(MAX_DOCUMENT_TITLE_LENGTH, `Title must be ${MAX_DOCUMENT_TITLE_LENGTH} characters or fewer.`)
      .optional(),
    contentHtml: z
      .string()
      .max(MAX_DOCUMENT_HTML_LENGTH, "Document content exceeds the maximum allowed size.")
      .optional(),
  })
  .refine((data) => data.title !== undefined || data.contentHtml !== undefined, {
    message: "Provide a title or content update.",
  });

export const upsertShareSchema = z.object({
  email: z.string().trim().email("Please enter a valid collaborator email."),
  role: z.enum(SHARE_ROLES),
});

export const updateShareRoleSchema = z.object({
  role: z.enum(SHARE_ROLES),
});

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  return first?.message || "Invalid request payload.";
}
