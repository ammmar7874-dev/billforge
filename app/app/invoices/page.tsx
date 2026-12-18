"use client";
import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import {
  customerName, planName, money, money0, metrics, num, fmtDate,
  invoiceSubtotal, invoiceTax, invoiceTotal, invoicePaid, invoiceCredited, invoiceBalance, displayStatus,
} from "@/lib/data";
import { Badge, statusTone, Modal, Drawer, Field, PaidStamp } from "@/components/ui";
import { CountUp, toast, toastUndo } from "@/components/fx";
import { downloadCsv } from "@/lib/export";

type SortKey = "issued" | "due" | "balance" | "number";
const FILTERS = ["all", "open", "partial", "overdue", "paid", "draft"] as const;

export default function Invoices() {
  const store = useStore();
  const { state } = store;
  const cur = state.settings.currency;
  const [open, setOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [subId, setSubId] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [sort, setSort] = useState<SortKey>("issued");
  const [payAmt, setPayAmt] = useState("");
  const [payMethod, setPayMethod] = useState("");
  const [payNote, setPayNote] = useState("");
  const [creditAmt, setCreditAmt] = useState("");
  const [creditReason, setCreditReason] = useState("");
  const [formError, setFormError] = useState("");

  const m = metrics(state);
  const billable = state.subscriptions.filter((s) => s.status === "active" || s.status === "trialing");
  const detail = state.invoices.find((i) => i.id === detailId);
  const detailCust = detail ? state.customers.find((c) => c.id === detail.customerId) : undefined;

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = state.invoices.filter((inv) => {
      if (filter !== "all" && displayStatus(inv) !== filter) return false;
      if (!needle) return true;
      return `${inv.number} ${customerName(state, inv.customerId)} ${inv.memo ?? ""}`.toLowerCase().includes(needle);
    });
    return [...filtered].sort((a, b) =>
      sort === "balance" ? invoiceBalance(b) - invoiceBalance(a)
      : sort === "number" ? b.number.localeCompare(a.number)
      : b[sort].localeCompare(a[sort]));
  }, [state, q, filter, sort]);

  function submit(e: FormEvent) {
    e.preventDefault();
    const target = subId || billable[0]?.id;
    if (!target) return;
    const before = store.snapshot();
    const number = store.createInvoiceFromSubscription(target);
    setOpen(false);
    if (number) toastUndo(`Invoice ${number} issued at the customer's own tax rate`, () => store.restore(before));
  }

  function payFull(id: string, number: string, balance: number) {
    const before = store.snapshot();
    const inv = state.invoices.find((i) => i.id === id);
    const cust = state.customers.find((c) => c.id === inv?.customerId);
    if (store.recordPayment(id, balance, cust?.paymentMethod ?? "Card on file", "settled in full")) {
      toastUndo(`${number} settled — ${money(balance, cur)} collected, stamp applied`, () => store.restore(before));
    }
  }

  function exportCsv() {
    downloadCsv("billforge-invoices.csv", [
      ["Number", "Customer", "Issued", "Due", "Status", "Subtotal", "Tax %", "Total", "Paid", "Credited", "Balance", "Currency"],
      ...rows.map((inv) => [
        inv.number, customerName(state, inv.customerId), inv.issued, inv.due, displayStatus(inv),
        invoiceSubtotal(inv).toFixed(2), (inv.taxRate * 100).toFixed(1), invoiceTotal(inv).toFixed(2),
        invoicePaid(inv).toFixed(2), invoiceCredited(inv).toFixed(2), invoiceBalance(inv).toFixed(2), cur,
      ]),
    ]);
    toast(`${rows.length} invoices exported to CSV`);
  }

  function submitPayment(e: FormEvent) {
    e.preventDefault();
    if (!detail) return;
    const amt = Number(payAmt);
    const balance = invoiceBalance(detail);
    if (!amt || amt <= 0) { setFormError("Enter an amount above zero."); return; }
    if (amt > balance + 0.005) { setFormError(`That is more than the ${money(balance, cur)} still open on ${detail.number}.`); return; }
    const before = store.snapshot();
    if (store.recordPayment(detail.id, amt, payMethod || detailCust?.paymentMethod || "Card on file", payNote)) {
      setPayAmt(""); setPayNote(""); setFormError("");
      const left = Math.round((balance - amt) * 100) / 100;
      toastUndo(left > 0 ? `${money(amt, cur)} recorded — ${money(left, cur)} still open` : `${detail.number} fully settled`, () => store.restore(before));
    }
  }

  function submitCredit(e: FormEvent) {
    e.preventDefault();
    if (!detail) return;
    const amt = Number(creditAmt);
    const balance = invoiceBalance(detail);
    if (!amt || amt <= 0) { setFormError("Credit amount must be above zero."); return; }
    if (amt > balance + 0.005) { setFormError(`Credit cannot exceed the ${money(balance, cur)} open balance.`); return; }
    if (!creditReason.trim()) { setFormError("A credit note needs a reason — auditors ask."); return; }
    const before = store.snapshot();
    const number = store.issueCreditNote(detail.id, amt, creditReason.trim());
    if (number) {
      setCreditAmt(""); setCreditReason(""); setFormError("");
      toastUndo(`${number} issued for ${money(amt, cur)} — balance adjusted`, () => store.restore(before));
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Invoices</h1>
          <p>Part-payments, credit notes and dunning — the untidy parts, handled</p>
        </div>
        <span style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-outline" onClick={exportCsv}>Export CSV ↓</button>
          <button className="btn btn-primary" onClick={() => setOpen(true)}>Create invoice <span className="arr">+</span></button>
        </span>
      </div>

      <div className="mrr-banner">
        <div>
          <p className="lbl">Still to collect</p>
          <div className="val"><CountUp value={m.outstanding} format={(n) => money(n, cur)} duration={800} /></div>
        </div>
        <p className="note">
          {money0(m.overdue, cur)} of that is overdue, {money0(m.paidDec, cur)} already collected in December.
          Balances below net off part-payments and credit notes — not just the invoice total.
        </p>
      </div>

      <section className="panel">
        <div className="toolbar">
          <input className="search" type="search" placeholder="Search number, customer, memo…" value={q}
            onChange={(e) => setQ(e.target.value)} aria-label="Search invoices" />
          <div className="chip-row" role="group" aria-label="Filter by status">
            {FILTERS.map((f) => (
              <button key={f} className={`chip ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
          <label className="sort-label">Sort
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort invoices">
              <option value="issued">Newest issued</option>
              <option value="due">Due date</option>
              <option value="balance">Largest balance</option>
              <option value="number">Invoice number</option>
            </select>
          </label>
        </div>
        <div className="table-wrap" style={{ marginTop: 14 }}>
          <table>
            <thead><tr><th>Invoice</th><th>Customer</th><th>Issued</th><th>Due</th><th>Status</th><th className="right">Total</th><th className="right">Balance</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {rows.map((inv) => {
                const st = displayStatus(inv);
                const bal = invoiceBalance(inv);
                return (
                  <tr key={inv.id}>
                    <td><span className="invoice-no">{inv.number}</span>{inv.memo && <div className="small">{inv.memo}</div>}</td>
                    <td>{customerName(state, inv.customerId)}</td>
                    <td>{fmtDate(inv.issued)}</td>
                    <td>{fmtDate(inv.due)}</td>
                    <td><Badge tone={statusTone(st)}>{st === "partial" ? "part-paid" : st}</Badge></td>
                    <td className="right">{money(invoiceTotal(inv), cur)}</td>
                    <td className="right"><strong>{st === "draft" ? "—" : money(bal, cur)}</strong></td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-outline btn-sm" onClick={() => { setDetailId(inv.id); setFormError(""); }}>Open</button>
                        {st === "draft" && (
                          <button className="btn btn-primary btn-sm" onClick={() => { store.sendInvoice(inv.id); toast(`${inv.number} sent to ${customerName(state, inv.customerId)}`); }}>Send</button>
                        )}
                        {st !== "paid" && st !== "draft" && bal > 0 && (
                          <button className="btn btn-primary btn-sm" onClick={() => payFull(inv.id, inv.number, bal)}>Settle</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <p className="empty">No {filter === "all" ? "" : filter} invoices match “{q}”. Clear the search or create one from a subscription.</p>}
        </div>
      </section>

      {open && (
        <Modal title="Create invoice from subscription" onClose={() => setOpen(false)}>
          <form onSubmit={submit}>
            <Field label="Subscription">
              <select value={subId || billable[0]?.id || ""} onChange={(e) => setSubId(e.target.value)} required>
                {billable.map((s) => (
                  <option key={s.id} value={s.id}>{customerName(state, s.customerId)} — {planName(state, s.planId)}</option>
                ))}
              </select>
            </Field>
            <p style={{ color: "var(--muted)", fontSize: ".92rem" }}>
              Tax and due date come from the customer record — edit them on the Customers page
              and the next invoice follows. Numbering continues from the last issued invoice.
            </p>
            <div className="modal-actions">
              <button className="btn btn-primary" type="submit">Create invoice</button>
              <button className="btn btn-outline" type="button" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}

      {detail && (
        <Drawer title={`Invoice ${detail.number}`} onClose={() => setDetailId(null)}>
          <PaidStamp show={displayStatus(detail) === "paid"} />
          <p style={{ color: "var(--muted)", marginTop: 0 }}>
            {customerName(state, detail.customerId)} · {detailCust?.flag} · issued {fmtDate(detail.issued)} · due {fmtDate(detail.due)}{" "}
            <Badge tone={statusTone(displayStatus(detail))}>{displayStatus(detail)}</Badge>
          </p>
          {detail.memo && <p className="memo-note">✎ {detail.memo}</p>}
          <ul className="inv-detail-lines">
            {detail.lines.map((l, i) => (
              <li key={i}>
                <span>{l.description}<small>{num(l.quantity)} × {l.unitPrice < 0.01 && l.unitPrice >= 0 ? `$${l.unitPrice}` : money(l.unitPrice, cur)}</small></span>
                <span className="amt">{money(l.quantity * l.unitPrice, cur)}</span>
              </li>
            ))}
            <li><span>Subtotal</span><span className="amt">{money(invoiceSubtotal(detail), cur)}</span></li>
            <li><span>{state.settings.taxLabel} ({Math.round(detail.taxRate * 1000) / 10}%)</span><span className="amt">{money(invoiceTax(detail), cur)}</span></li>
            {(detail.creditNotes ?? []).map((c) => (
              <li key={c.id} className="credit-line"><span>{c.number} — {c.reason}<small>{fmtDate(c.date)}</small></span><span className="amt">−{money(c.amount, cur)}</span></li>
            ))}
            {(detail.payments ?? []).map((p) => (
              <li key={p.id} className="pay-line"><span>Paid {fmtDate(p.date)} · {p.method}{p.note && <small>{p.note}</small>}</span><span className="amt">−{money(p.amount, cur)}</span></li>
            ))}
          </ul>
          <div className="inv-detail-total">
            <span className="mono" style={{ fontSize: ".78rem", letterSpacing: ".14em", textTransform: "uppercase", color: "var(--muted)" }}>
              {invoiceBalance(detail) <= 0 ? "Settled" : "Balance open"}
            </span>
            <strong><CountUp value={invoiceBalance(detail)} format={(n) => money(n, cur)} duration={700} /></strong>
          </div>

          {formError && <p className="form-error" role="alert">{formError}</p>}

          {displayStatus(detail) !== "paid" && displayStatus(detail) !== "draft" && (
            <>
              <form onSubmit={submitPayment} className="drawer-form">
                <h3>Record a payment</h3>
                <div className="form-grid">
                  <Field label={`Amount (${cur})`}>
                    <input type="number" min="0.01" step="0.01" required value={payAmt} onChange={(e) => setPayAmt(e.target.value)}
                      placeholder={invoiceBalance(detail).toFixed(2)} />
                  </Field>
                  <Field label="Method">
                    <input value={payMethod} onChange={(e) => setPayMethod(e.target.value)} placeholder={detailCust?.paymentMethod ?? "Card on file"} />
                  </Field>
                </div>
                <Field label="Note (optional)"><input value={payNote} onChange={(e) => setPayNote(e.target.value)} placeholder="e.g. first of two instalments" /></Field>
                <button className="btn btn-primary btn-sm" type="submit">Record payment</button>
                <button className="btn btn-ghost btn-sm" type="button" onClick={() => setPayAmt(invoiceBalance(detail).toFixed(2))}>Fill full balance</button>
              </form>

              <form onSubmit={submitCredit} className="drawer-form">
                <h3>Issue a credit note</h3>
                <div className="form-grid">
                  <Field label={`Credit amount (${cur})`}>
                    <input type="number" min="0.01" step="0.01" required value={creditAmt} onChange={(e) => setCreditAmt(e.target.value)} placeholder="38.50" />
                  </Field>
                  <Field label="Reason">
                    <input required value={creditReason} onChange={(e) => setCreditReason(e.target.value)} placeholder="Duplicate events during outage" />
                  </Field>
                </div>
                <button className="btn btn-outline btn-sm" type="submit">Issue credit note</button>
              </form>
            </>
          )}

          {(detail.dunning?.length ?? 0) > 0 || displayStatus(detail) === "overdue" ? (
            <div className="drawer-form">
              <h3>Dunning timeline</h3>
              <ol className="dunning-list">
                {(detail.dunning ?? []).map((d) => (
                  <li key={d.id}><span className="mono">{fmtDate(d.date)}</span><span><strong>{d.action}</strong><small>{d.result}</small></span></li>
                ))}
                {(detail.dunning?.length ?? 0) === 0 && <li><span>No reminders sent yet.</span></li>}
              </ol>
              {displayStatus(detail) === "overdue" && (
                <button className="btn btn-outline btn-sm" onClick={() => toast(store.retryDunning(detail.id))}>
                  Run next dunning step
                </button>
              )}
            </div>
          ) : null}

          <div className="modal-actions" style={{ marginTop: 26 }}>
            <Link href={`/print/${detail.id}`} target="_blank" className="btn btn-dark btn-sm">Print / PDF view ↗</Link>
            <button className="btn btn-outline" onClick={() => setDetailId(null)}>Close</button>
          </div>
          <p className="mono" style={{ color: "var(--muted)", fontSize: ".78rem", marginTop: 28 }}>
            {"// generated by BillForge · "}{state.settings.companyName}{" · demo document, no real payment"}
          </p>
        </Drawer>
      )}
    </>
  );
}
