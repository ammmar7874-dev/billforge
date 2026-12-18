"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import {
  metrics, cashflowByMonth, money, money0, customerName, invoiceTotal, invoiceBalance,
  displayStatus, fmtDate,
} from "@/lib/data";
import { Stat, Badge, statusTone } from "@/components/ui";

const IMG = (id: string, w = 1000) => `https://images.unsplash.com/photo-${id}?q=80&w=${w}&auto=format&fit=crop`;

export default function Dashboard() {
  const { state } = useStore();
  const cur = state.settings.currency;
  const m = metrics(state);
  const [range, setRange] = useState<3 | 6>(6);
  const [hover, setHover] = useState<string | null>(null);
  const cash = cashflowByMonth(state).slice(-range);
  const maxCash = Math.max(...cash.flatMap((c) => [c.invoiced, c.collected]), 1);
  const recent = [...state.invoices].sort((a, b) => b.issued.localeCompare(a.issued)).slice(0, 5);

  const topCustomers = useMemo(() => state.customers
    .map((c) => ({
      customer: c,
      billed: state.invoices.filter((i) => i.customerId === c.id && i.status !== "draft").reduce((s, i) => s + invoiceTotal(i), 0),
      owed: state.invoices.filter((i) => i.customerId === c.id && i.status !== "draft").reduce((s, i) => s + invoiceBalance(i), 0),
    }))
    .filter((r) => r.billed > 0)
    .sort((a, b) => b.billed - a.billed)
    .slice(0, 5), [state]);
  const maxBilled = Math.max(...topCustomers.map((r) => r.billed), 1);

  const aging = useMemo(() => {
    const now = new Date();
    const buckets = [
      { label: "Current (not due)", min: -Infinity, max: 0, total: 0, count: 0 },
      { label: "1–30 days late", min: 1, max: 30, total: 0, count: 0 },
      { label: "31–60 days late", min: 31, max: 60, total: 0, count: 0 },
      { label: "60+ days late", min: 61, max: Infinity, total: 0, count: 0 },
    ];
    state.invoices.filter((i) => displayStatus(i) !== "draft" && invoiceBalance(i) > 0).forEach((inv) => {
      const days = Math.floor((now.getTime() - new Date(inv.due + "T00:00:00").getTime()) / 86400000);
      const b = buckets.find((x) => days >= x.min && days <= x.max) ?? buckets[0];
      b.total += invoiceBalance(inv); b.count += 1;
    });
    return buckets;
  }, [state]);
  const maxAging = Math.max(...aging.map((b) => b.total), 1);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>December, <span style={{ color: "var(--gold)" }}>by the numbers.</span></h1>
          <p>{state.settings.companyName} · December 2026 · all amounts {cur}</p>
        </div>
        <span style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/app/invoices" className="btn btn-outline">Chase balances</Link>
          <Link href="/app/usage" className="btn btn-primary">Record usage <span className="arr">→</span></Link>
        </span>
      </div>

      <div className="stats">
        <Stat index={0} label="MRR" value={money0(m.mrr, cur)} numeric={m.mrr} format={(n) => money0(n, cur)} sub={`${money0(m.arr, cur)} ARR run-rate`} />
        <Stat index={1} label="Still to collect" value={money0(m.outstanding, cur)} numeric={m.outstanding} format={(n) => money0(n, cur)} sub={`${money0(m.overdue, cur)} overdue`} />
        <Stat index={2} label="Collected in December" value={money0(m.paidDec, cur)} numeric={m.paidDec} format={(n) => money0(n, cur)} sub="Actual payments received, incl. part-payments" />
        <Stat index={3} label="Active subscriptions" value={String(m.activeSubs)} numeric={m.activeSubs} sub={`${m.customers} active customers`} />
      </div>

      <section className="panel">
        <div className="panel-head-row">
          <div>
            <h2>Cash flow — invoiced vs collected</h2>
            <p className="panel-sub">Gold is money in the bank; ink is paper issued. The gap is your receivables.</p>
          </div>
          <div className="chip-row" role="group" aria-label="Chart range">
            {([3, 6] as const).map((r) => (
              <button key={r} className={`chip ${range === r ? "on" : ""}`} onClick={() => setRange(r)}>{r} months</button>
            ))}
          </div>
        </div>
        <div className="cash-chart" role="img" aria-label={cash.map((c) => `${c.month}: invoiced ${money0(c.invoiced, cur)}, collected ${money0(c.collected, cur)}`).join("; ")}>
          {cash.map((c) => (
            <div className="cash-col" key={c.key} onMouseEnter={() => setHover(c.key)} onMouseLeave={() => setHover(null)}>
              <div className={`cash-tip ${hover === c.key ? "show" : ""}`}>
                <strong>{c.month}</strong>
                <span>Invoiced {money(c.invoiced, cur)}</span>
                <span>Collected {money(c.collected, cur)}</span>
              </div>
              <div className="cash-bars">
                <div className="cash-bar invoiced" style={{ height: `${Math.max(2, (c.invoiced / maxCash) * 100)}%` }} />
                <div className="cash-bar collected" style={{ height: `${Math.max(2, (c.collected / maxCash) * 100)}%` }} />
              </div>
              <span className="bar-label">{c.month}</span>
            </div>
          ))}
        </div>
        <p className="chart-legend"><i className="swatch invoiced" /> Invoiced <i className="swatch collected" /> Collected</p>
      </section>

      <div className="dash-duo">
        <section className="panel">
          <h2>Top customers by billed revenue</h2>
          <p className="panel-sub">All invoices on file, drafts excluded. Owed amounts in red.</p>
          <ol className="rank-list">
            {topCustomers.map((r, i) => (
              <li key={r.customer.id}>
                <span className="rank-no">{String(i + 1).padStart(2, "0")}</span>
                <span className="rank-main">
                  <strong>{r.customer.company}</strong>
                  <small>{r.customer.flag} · {r.customer.paymentMethod}</small>
                  <span className="rank-bar"><i style={{ width: `${(r.billed / maxBilled) * 100}%` }} /></span>
                </span>
                <span className="rank-amt">
                  <strong>{money0(r.billed, cur)}</strong>
                  {r.owed > 0 && <small className="owed">{money0(r.owed, cur)} owed</small>}
                </span>
              </li>
            ))}
            {topCustomers.length === 0 && <li className="empty">No invoices yet — create one from a subscription.</li>}
          </ol>
        </section>

        <section className="panel">
          <h2>Receivables aging</h2>
          <p className="panel-sub">Open balances by how long they have been sitting past due.</p>
          <div className="aging-list">
            {aging.map((b, i) => (
              <div className="aging-row" key={b.label}>
                <span className="aging-label">{b.label}<small>{b.count} invoice{b.count === 1 ? "" : "s"}</small></span>
                <span className="aging-track"><i className={`aging-fill tone-${i}`} style={{ width: `${Math.max(2, (b.total / maxAging) * 100)}%` }} /></span>
                <strong className="mono">{money0(b.total, cur)}</strong>
              </div>
            ))}
          </div>
          <p style={{ marginTop: 16 }}>
            <Link href="/app/invoices" className="btn btn-outline btn-sm">Open the dunning queue <span className="arr">→</span></Link>
          </p>
        </section>
      </div>

      <div className="dash-strip">
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG("1497366754035-f200968a6e72")} alt="Bright modern office where the finance team works" loading="lazy" />
          <figcaption><strong>Year-end close</strong>books balanced to the cent</figcaption>
        </figure>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG("1563013544-824ae1b704d3", 800)} alt="Paying an invoice from a phone" loading="lazy" />
          <figcaption><strong>Part-paid, not forgotten</strong>Fjordline · Visa •••• 8814</figcaption>
        </figure>
        <figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG("1526304640581-d334cdbbf45e", 800)} alt="Cash collected and counted" loading="lazy" />
          <figcaption><strong>{money0(m.paidDec, cur)} collected</strong>so far in December</figcaption>
        </figure>
      </div>

      <section className="panel">
        <h2>Latest invoices</h2>
        <p className="panel-sub">Balances net off part-payments and credit notes.</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Invoice</th><th>Customer</th><th>Issued</th><th>Status</th><th className="right">Total</th><th className="right">Balance</th></tr></thead>
            <tbody>
              {recent.map((inv) => (
                <tr key={inv.id}>
                  <td><span className="invoice-no">{inv.number}</span></td>
                  <td>{customerName(state, inv.customerId)}</td>
                  <td>{fmtDate(inv.issued)}</td>
                  <td><Badge tone={statusTone(displayStatus(inv))}>{displayStatus(inv) === "partial" ? "part-paid" : displayStatus(inv)}</Badge></td>
                  <td className="right">{money(invoiceTotal(inv), cur)}</td>
                  <td className="right"><strong>{money(invoiceBalance(inv), cur)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 18 }}>
          <Link href="/app/invoices" className="btn btn-outline btn-sm">View all invoices <span className="arr">→</span></Link>
        </p>
      </section>
    </>
  );
}
