"use client";
import { FormEvent, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Customer, fmtDate, subscriptionMonthly, money0, invoiceBalance } from "@/lib/data";
import { Badge, statusTone, Modal, Drawer, Field } from "@/components/ui";
import { toast, toastUndo } from "@/components/fx";
import { downloadCsv } from "@/lib/export";

const FLAGS: Record<string, string> = {
  Sweden: "🇸🇪 SE", Germany: "🇩🇪 DE", "United Kingdom": "🇬🇧 GB", India: "🇮🇳 IN", Spain: "🇪🇸 ES",
  Canada: "🇨🇦 CA", Nigeria: "🇳🇬 NG", "United States": "🇺🇸 US", Belgium: "🇧🇪 BE", Pakistan: "🇵🇰 PK", France: "🇫🇷 FR",
};

export default function Customers() {
  const store = useStore();
  const { state } = store;
  const cur = state.settings.currency;
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("value");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", company: "", email: "", country: "Germany", taxRate: "19", paymentMethod: "" });

  const customerMrr = (id: string) =>
    state.subscriptions.filter((s) => s.customerId === id).reduce((sum, s) => sum + subscriptionMonthly(state, s), 0);
  const customerOwed = (id: string) =>
    state.invoices.filter((i) => i.customerId === id && i.status !== "draft").reduce((sum, i) => sum + invoiceBalance(i), 0);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = state.customers.filter((c) =>
      (statusFilter === "all" || c.status === statusFilter) &&
      [c.company, c.name, c.email, c.country, c.taxId].join(" ").toLowerCase().includes(needle));
    return [...filtered].sort((a, b) =>
      sort === "value" ? customerMrr(b.id) - customerMrr(a.id)
      : sort === "owed" ? customerOwed(b.id) - customerOwed(a.id)
      : sort === "since" ? a.since.localeCompare(b.since)
      : a.company.localeCompare(b.company));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, q, statusFilter, sort]);

  const editing = state.customers.find((c) => c.id === editId);
  const [editForm, setEditForm] = useState<Partial<Customer> & { taxPct?: string }>({});

  function openEdit(c: Customer) {
    setEditId(c.id); setError("");
    setEditForm({ ...c, taxPct: String(Math.round(c.taxRate * 1000) / 10) });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { setError("That billing email does not look complete."); return; }
    if (state.customers.some((c) => c.company.toLowerCase() === form.company.trim().toLowerCase())) {
      setError(`${form.company} is already in the ledger — open their row instead of duplicating.`); return;
    }
    const tax = Number(form.taxRate);
    if (Number.isNaN(tax) || tax < 0 || tax > 40) { setError("Tax rate must be between 0% and 40%."); return; }
    const before = store.snapshot();
    store.addCustomer({
      name: form.name, company: form.company, email: form.email, country: form.country,
      flag: FLAGS[form.country] ?? "🌍", taxRate: tax / 100, taxId: "—",
      paymentMethod: form.paymentMethod || "Card not yet on file", termsDays: state.settings.paymentTermsDays, dunning: "—",
    });
    toastUndo(`${form.company} added — invoices will use ${tax}% tax`, () => store.restore(before));
    setForm({ name: "", company: "", email: "", country: "Germany", taxRate: "19", paymentMethod: "" });
    setError(""); setOpen(false);
  }

  function submitEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const tax = Number(editForm.taxPct);
    if (Number.isNaN(tax) || tax < 0 || tax > 40) { setError("Tax rate must be between 0% and 40%."); return; }
    if (editForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email)) { setError("That billing email does not look complete."); return; }
    const before = store.snapshot();
    store.updateCustomer(editing.id, { ...editForm, taxRate: tax / 100, taxPct: undefined } as Partial<Customer>);
    toastUndo(`${editing.company} updated — next invoice uses ${tax}% tax, ${editForm.termsDays ?? editing.termsDays}-day terms`, () => store.restore(before));
    setEditId(null); setError("");
  }

  function exportCsv() {
    downloadCsv("billforge-customers.csv", [
      ["Company", "Contact", "Email", "Country", "Tax ID", "Tax %", "Payment method", "Terms (days)", "Status", "Since", "Monthly value", "Balance owed"],
      ...rows.map((c) => [c.company, c.name, c.email, c.country, c.taxId, (c.taxRate * 100).toFixed(1), c.paymentMethod, c.termsDays, c.status, c.since, customerMrr(c.id).toFixed(2), customerOwed(c.id).toFixed(2)]),
    ]);
    toast(`${rows.length} customers exported to CSV`);
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Customers</h1><p>{state.customers.length} accounts · tax, payment method and dunning state per row</p></div>
        <span style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-outline" onClick={exportCsv}>Export CSV ↓</button>
          <button className="btn btn-primary" onClick={() => { setOpen(true); setError(""); }}>Add customer <span className="arr">+</span></button>
        </span>
      </div>
      <section className="panel">
        <div className="toolbar">
          <input className="search" type="search" placeholder="Search company, contact, email, tax ID…" value={q}
            onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
          <div className="chip-row" role="group" aria-label="Filter by status">
            {["all", "active", "trial", "churned"].map((f) => (
              <button key={f} className={`chip ${statusFilter === f ? "on" : ""}`} onClick={() => setStatusFilter(f)}>{f}</button>
            ))}
          </div>
          <label className="sort-label">Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort customers">
              <option value="value">Monthly value</option>
              <option value="owed">Balance owed</option>
              <option value="name">Company A–Z</option>
              <option value="since">Longest with us</option>
            </select>
          </label>
        </div>
        <div className="table-wrap" style={{ marginTop: 14 }}>
          <table>
            <thead><tr><th>Company</th><th>Billing contact</th><th>Tax</th><th>Payment</th><th>Dunning</th><th>Status</th><th className="right">Monthly</th><th className="right">Owed</th><th /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><span className="main">{c.company}</span><div className="small">{c.flag} · since {fmtDate(c.since)}</div></td>
                  <td>{c.name}<div className="small">{c.email}</div></td>
                  <td className="mono">{Math.round(c.taxRate * 1000) / 10}%<div className="small">{c.taxId}</div></td>
                  <td>{c.paymentMethod}<div className="small">{c.termsDays}-day terms</div></td>
                  <td className={c.dunning === "—" ? "small" : "dunning-cell"}>{c.dunning}</td>
                  <td><Badge tone={statusTone(c.status)}>{c.status}</Badge></td>
                  <td className="right"><strong>{money0(customerMrr(c.id), cur)}</strong></td>
                  <td className="right">{customerOwed(c.id) > 0 ? <strong className="owed">{money0(customerOwed(c.id), cur)}</strong> : "—"}</td>
                  <td><button className="btn btn-outline btn-sm" onClick={() => openEdit(c)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="empty">No {statusFilter === "all" ? "" : statusFilter} customers match “{q}”.</p>}
        </div>
      </section>

      {open && (
        <Modal title="Add customer" onClose={() => setOpen(false)}>
          <form onSubmit={submit}>
            <Field label="Company"><input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Brugge Freight BV" /></Field>
            <Field label="Billing contact name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Wouter Janssens" /></Field>
            <Field label="Billing email"><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="facturen@company.be" /></Field>
            <div className="form-grid">
              <Field label="Country">
                <select value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })}>
                  {Object.keys(FLAGS).map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Tax rate (%)"><input required type="number" min="0" max="40" step="any" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: e.target.value })} /></Field>
            </div>
            <Field label="Payment method"><input value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} placeholder="SEPA · DE89 •••• 4471" /></Field>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button className="btn btn-primary" type="submit">Add customer</button>
              <button className="btn btn-outline" type="button" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}

      {editing && (
        <Drawer title={editing.company} onClose={() => setEditId(null)}>
          <p style={{ color: "var(--muted)", marginTop: 0 }}>
            {editing.flag} · customer since {fmtDate(editing.since)} · <Badge tone={statusTone(editing.status)}>{editing.status}</Badge>
          </p>
          <form onSubmit={submitEdit}>
            <Field label="Billing contact"><input value={editForm.name ?? ""} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} /></Field>
            <Field label="Billing email"><input type="email" value={editForm.email ?? ""} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="Tax rate (%) — applies to new invoices">
                <input type="number" min="0" max="40" step="any" value={editForm.taxPct ?? ""} onChange={(e) => setEditForm({ ...editForm, taxPct: e.target.value })} />
              </Field>
              <Field label="Payment terms (days)">
                <input type="number" min="0" max="120" value={editForm.termsDays ?? 14} onChange={(e) => setEditForm({ ...editForm, termsDays: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Tax ID"><input value={editForm.taxId ?? ""} onChange={(e) => setEditForm({ ...editForm, taxId: e.target.value })} /></Field>
            <Field label="Payment method"><input value={editForm.paymentMethod ?? ""} onChange={(e) => setEditForm({ ...editForm, paymentMethod: e.target.value })} /></Field>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button className="btn btn-primary" type="submit">Save changes</button>
              <button className="btn btn-outline" type="button" onClick={() => setEditId(null)}>Cancel</button>
            </div>
          </form>
          <p className="panel-sub" style={{ marginTop: 20 }}>
            Existing invoices keep the rate they were issued at — only new invoices pick up changes.
            That is deliberate: tax law does not rewrite history.
          </p>
        </Drawer>
      )}
    </>
  );
}
