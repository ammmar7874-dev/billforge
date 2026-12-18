import { NextResponse } from "next/server";
import { seed, subscriptionMonthly } from "@/lib/data";

export async function GET() {
  return NextResponse.json({ data: seed.subscriptions.map((s) => ({ ...s, monthly_value: Math.round(subscriptionMonthly(seed, s) * 100) / 100 })) });
}
