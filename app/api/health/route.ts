import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ status: "ok", service: "billforge-web", mode: "demo", version: "1.0.0" });
}
