import { NextRequest, NextResponse } from "next/server";
import { seed, METERS, uid } from "@/lib/data";

export async function GET() { return NextResponse.json({ data: seed.usage }); }
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const meter = METERS[body.meter];
  if (!body.customer_id || !meter || !body.quantity) {
    return NextResponse.json({ error: "customer_id, a valid meter and quantity are required" }, { status: 422 });
  }
  const event = { id: uid("use"), customer_id: body.customer_id, meter: body.meter, quantity: body.quantity, date: new Date().toISOString().slice(0, 10) };
  return NextResponse.json({ data: { ...event, priced_at: Math.round(body.quantity * meter.pricePerUnit * 100) / 100, currency: "USD" } }, { status: 201 });
}
