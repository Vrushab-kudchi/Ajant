import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema";

function resolveDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim() || "file:./data/ajaia.db";
  if (url.startsWith("file:")) {
    const filePath = url.slice("file:".length);
    if (filePath && filePath !== ":memory:") {
      const resolved = path.isAbsolute(filePath)
        ? filePath
        : path.resolve(process.cwd(), filePath);
      fs.mkdirSync(path.dirname(resolved), { recursive: true });
    }
  }
  return url;
}

const globalForDb = globalThis as unknown as {
  libsqlClient?: Client;
  drizzleDb?: LibSQLDatabase<typeof schema>;
};

export function getDbClient(): Client {
  if (!globalForDb.libsqlClient) {
    const url = resolveDatabaseUrl();
    const authToken = process.env.DATABASE_AUTH_TOKEN?.trim() || undefined;
    globalForDb.libsqlClient = createClient(authToken ? { url, authToken } : { url });
  }
  return globalForDb.libsqlClient;
}

export const db: LibSQLDatabase<typeof schema> =
  globalForDb.drizzleDb ?? drizzle(getDbClient(), { schema });

if (process.env.NODE_ENV !== "production") {
  globalForDb.drizzleDb = db;
}

let fkEnabled = false;
export async function ensureForeignKeys(): Promise<void> {
  if (fkEnabled) return;
  const url = process.env.DATABASE_URL?.trim() || "file:./data/ajaia.db";
  if (url.startsWith("file:")) {
    await getDbClient().execute("PRAGMA foreign_keys = ON;");
  }
  fkEnabled = true;
}
