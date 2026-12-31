import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ajaia-docs",
    timestamp: new Date().toISOString(),
  });
}
