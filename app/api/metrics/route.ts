import { NextResponse } from "next/server";
import { seed, metrics, usageRevenueByMonth } from "@/lib/data";

export async function GET() {
  const m = metrics(seed);
  return NextResponse.json({ data: { ...m, usage_revenue_by_month: usageRevenueByMonth(seed) } });
}
