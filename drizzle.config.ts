import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL || "file:./data/ajaia.db";
const authToken = process.env.DATABASE_AUTH_TOKEN || undefined;

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: url.startsWith("libsql://") || url.startsWith("https://") ? "turso" : "sqlite",
  dbCredentials: authToken ? { url, authToken } : { url },
});
