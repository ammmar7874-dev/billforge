"use client";
import { use } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import {
  money, num, fmtDate, invoiceSubtotal, invoiceTax, invoiceTotal,
  invoicePaid, invoiceCredited, invoiceBalance, displayStatus,
} from "@/lib/data";

export default function PrintInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { state, ready } = useStore();
  const inv = state.invoices.find((i) => i.id === id);
  const cust = inv ? state.customers.find((c) => c.id === inv.customerId) : undefined;
  const s = state.settings;

  if (!ready) return <div className="shell-loading">{"// fetching the invoice…"}</div>;
  if (!inv || !cust) return (
    <main className="print-wrap"><p className="empty">That invoice is not in this workspace. <Link href="/app/invoices">Back to invoices</Link></p></main>
  );

  return (
    <main className="print-wrap">
      <div className="print-actions">
        <Link href="/app/invoices" className="btn btn-outline btn-sm">← Invoices</Link>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>Print / save as PDF</button>
      </div>
      <article className="print-sheet" aria-label={`Invoice ${inv.number}`}>
        <header className="print-head">
          <div>
            <p className="print-brand"><span className="brand-mark">B</span> {s.companyName}</p>
            <p className="small">{s.companyCity} · billing@{s.companyName.toLowerCase().replace(/[^a-z]/g, "")}.example</p>
          </div>
          <div className="print-no">
            <span>INVOICE</span>
            <strong>{inv.number}</strong>
            <span>Issued {fmtDate(inv.issued)} · Due {fmtDate(inv.due)}</span>
            <span className="print-status">{displayStatus(inv)}</span>
          </div>
        </header>
        <section className="print-billto">
          <p className="lbl">Billed to</p>
          <strong>{cust.company}</strong>
          <span>{cust.name} · {cust.email}</span>
          <span>{cust.country} · Tax ID {cust.taxId}</span>
          {inv.memo && <span className="memo-note">✎ {inv.memo}</span>}
        </section>
        <table className="print-table">
          <thead><tr><th>Description</th><th className="right">Qty</th><th className="right">Unit</th><th className="right">Amount</th></tr></thead>
          <tbody>
            {inv.lines.map((l, i) => (
              <tr key={i}>
                <td>{l.description}</td>
                <td className="right mono">{num(l.quantity)}</td>
                <td className="right mono">{l.unitPrice < 0.01 && l.unitPrice >= 0 ? `$${l.unitPrice}` : money(l.unitPrice, s.currency)}</td>
                <td className="right mono">{money(l.quantity * l.unitPrice, s.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="print-totals">
          <div><dt>Subtotal</dt><dd>{money(invoiceSubtotal(inv), s.currency)}</dd></div>
          <div><dt>{s.taxLabel} ({Math.round(inv.taxRate * 1000) / 10}%)</dt><dd>{money(invoiceTax(inv), s.currency)}</dd></div>
          <div className="grand"><dt>Total</dt><dd>{money(invoiceTotal(inv), s.currency)}</dd></div>
          {invoiceCredited(inv) > 0 && <div><dt>Credit notes applied</dt><dd>−{money(invoiceCredited(inv), s.currency)}</dd></div>}
          {invoicePaid(inv) > 0 && <div><dt>Payments received</dt><dd>−{money(invoicePaid(inv), s.currency)}</dd></div>}
          <div className="grand"><dt>Balance due</dt><dd>{money(invoiceBalance(inv), s.currency)}</dd></div>
        </dl>
        {(inv.payments.length > 0 || inv.creditNotes.length > 0) && (
          <section className="print-history">
            <p className="lbl">Payment history</p>
            <ul>
              {inv.payments.map((p) => <li key={p.id}>{fmtDate(p.date)} — {money(p.amount, s.currency)} via {p.method}{p.note ? ` · ${p.note}` : ""}</li>)}
              {inv.creditNotes.map((c) => <li key={c.id}>{fmtDate(c.date)} — {c.number}, credit {money(c.amount, s.currency)} · {c.reason}</li>)}
            </ul>
          </section>
        )}
        {invoiceBalance(inv) <= 0 && <span className="paid-stamp print-stamp">Paid</span>}
        <footer className="print-foot">
          <span>{s.footerNote}</span>
          <span className="barcode" aria-hidden="true" />
        </footer>
      </article>
    </main>
  );
}
