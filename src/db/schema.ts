import { sqliteTable, text, integer, uniqueIndex, index } from "drizzle-orm/sqlite-core";

export const SHARE_ROLES = ["VIEWER", "EDITOR"] as const;
export type ShareRole = (typeof SHARE_ROLES)[number];
export type DocumentRole = "OWNER" | ShareRole;

export const SOURCE_TYPES = ["blank", "txt", "md", "docx"] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  avatarColor: text("avatar_color").notNull().default("#2563EB"),
  createdAt: integer("created_at").notNull(),
});

export const documents = sqliteTable(
  "documents",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    contentHtml: text("content_html").notNull().default("<p></p>"),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceType: text("source_type").$type<SourceType>().notNull().default("blank"),
    sourceFilename: text("source_filename"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("documents_owner_idx").on(table.ownerId),
    index("documents_updated_idx").on(table.updatedAt),
  ]
);

export const documentShares = sqliteTable(
  "document_shares",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role").$type<ShareRole>().notNull().default("VIEWER"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("document_shares_doc_user_unique").on(table.documentId, table.userId),
    index("document_shares_user_idx").on(table.userId),
  ]
);

export type User = typeof users.$inferSelect;
export type PublicUser = Omit<User, "passwordHash">;
export type DocumentRecord = typeof documents.$inferSelect;
export type DocumentShareRecord = typeof documentShares.$inferSelect;
