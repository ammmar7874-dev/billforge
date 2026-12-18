import { NextResponse } from "next/server";
import { seed, invoiceSubtotal, invoiceTax, invoiceTotal } from "@/lib/data";

export async function GET() {
  return NextResponse.json({
    data: seed.invoices.map((i) => ({
      ...i,
      subtotal: Math.round(invoiceSubtotal(i) * 100) / 100,
      tax: Math.round(invoiceTax(i) * 100) / 100,
      total: Math.round(invoiceTotal(i) * 100) / 100,
    })),
  });
}
