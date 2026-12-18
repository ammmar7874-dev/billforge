import { NextRequest, NextResponse } from "next/server";
import { seed, uid } from "@/lib/data";

export async function GET() { return NextResponse.json({ data: seed.customers }); }
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (!body.company || !body.email) return NextResponse.json({ error: "company and email are required" }, { status: 422 });
  return NextResponse.json({ data: { id: uid("cus"), status: "active", since: new Date().toISOString().slice(0, 10), ...body } }, { status: 201 });
}
