import { NextResponse } from "next/server";
import { asc, ne } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireApiUser } from "@/lib/auth";

export async function GET() {
  try {
    const auth = await requireApiUser();
    if (auth.response) return auth.response;

    const directory = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        avatarColor: users.avatarColor,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(ne(users.id, auth.user.id))
      .orderBy(asc(users.name));

    return NextResponse.json({ users: directory });
  } catch (err) {
    console.error("[GET /api/users]", err);
    return NextResponse.json({ error: "Failed to load users." }, { status: 500 });
  }
}
