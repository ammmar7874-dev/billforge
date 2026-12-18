"use client";
import { FormEvent, useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { Settings, money, nextInvoiceNumber } from "@/lib/data";
import { Field } from "@/components/ui";
import { toast, toastUndo } from "@/components/fx";

export default function SettingsPage() {
  const store = useStore();
  const { state } = store;
  const [form, setForm] = useState<Settings>(state.settings);
  const [error, setError] = useState("");
  useEffect(() => { setForm(state.settings); }, [state.settings]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.companyName.trim()) { setError("Company name cannot be blank — it prints on every invoice."); return; }
    if (!/^[A-Za-z]{1,6}$/.test(form.invoicePrefix.trim())) { setError("Invoice prefix: 1–6 letters, e.g. BF or INV."); return; }
    if (form.paymentTermsDays < 0 || form.paymentTermsDays > 120) { setError("Payment terms must be between 0 and 120 days."); return; }
    const before = store.snapshot();
    store.updateSettings({ ...form, invoicePrefix: form.invoicePrefix.trim().toUpperCase() });
    setError("");
    toastUndo("Settings saved — new invoices and print views follow them", () => store.restore(before));
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Settings</h1><p>These print on invoices, drive numbering and set default terms</p></div>
      </div>
      <div className="settings-grid">
        <section className="panel">
          <form onSubmit={submit}>
            <Field label="Company name"><input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></Field>
            <div className="form-grid">
              <Field label="City"><input value={form.companyCity} onChange={(e) => setForm({ ...form, companyCity: e.target.value })} /></Field>
              <Field label="Currency">
                <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
                  <option value="USD">USD — US dollar</option>
                  <option value="EUR">EUR — Euro</option>
                  <option value="GBP">GBP — Pound sterling</option>
                  <option value="SEK">SEK — Swedish krona</option>
                  <option value="PKR">PKR — Pakistani rupee</option>
                </select>
              </Field>
            </div>
            <div className="form-grid">
              <Field label="Invoice prefix"><input required value={form.invoicePrefix} onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })} placeholder="BF" /></Field>
              <Field label="Default payment terms (days)">
                <input type="number" min="0" max="120" required value={form.paymentTermsDays}
                  onChange={(e) => setForm({ ...form, paymentTermsDays: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label="Tax label on invoices"><input value={form.taxLabel} onChange={(e) => setForm({ ...form, taxLabel: e.target.value })} placeholder="VAT / GST" /></Field>
            <Field label="Invoice footer note"><input value={form.footerNote} onChange={(e) => setForm({ ...form, footerNote: e.target.value })} /></Field>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="btn btn-primary" type="submit">Save settings <span className="arr">→</span></button>
          </form>
        </section>
        <aside className="panel settings-preview" aria-label="Invoice preview">
          <p className="kicker">Live preview</p>
          <div className="invoice-card mini-invoice">
            <div className="inv-head">
              <div><span className="inv-brand">{form.companyName || "Your company"}</span><small>{form.companyCity}</small></div>
              <div className="inv-no">INVOICE<strong>{nextInvoiceNumber({ ...state, settings: form })}</strong>due in {form.paymentTermsDays} days</div>
            </div>
            <ul className="inv-lines">
              <li><span>Ledger Growth — January<small>flat · 1 workspace</small></span><span className="amt">{money(84, form.currency)}</span></li>
              <li><span>{form.taxLabel || "Tax"} 25%</span><span className="amt">{money(21, form.currency)}</span></li>
            </ul>
            <div className="inv-total"><span>Total due</span><strong>{money(105, form.currency)}</strong></div>
            <p className="small" style={{ marginTop: 14 }}>{form.footerNote}</p>
          </div>
          <p className="panel-sub" style={{ marginTop: 18 }}>
            Customer-level tax rates and terms still win over these defaults — Hartwell &amp; Grey
            stays on 30 days whatever you set here.
          </p>
        </aside>
      </div>
    </>
  );
}
