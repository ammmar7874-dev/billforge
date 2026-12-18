import { NextRequest, NextResponse } from "next/server";
import { seed, uid } from "@/lib/data";

export async function GET() { return NextResponse.json({ data: seed.plans }); }
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  if (!body.name || body.price === undefined) return NextResponse.json({ error: "name and price are required" }, { status: 422 });
  return NextResponse.json({ data: { id: uid("plan"), active: true, interval: "month", features: [], ...body } }, { status: 201 });
}
