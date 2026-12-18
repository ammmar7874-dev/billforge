"use client";
import { FormEvent, useState } from "react";
import { useStore } from "@/lib/store";
import { PricingModel, money } from "@/lib/data";
import { Badge, Modal, Field } from "@/components/ui";
import { toast, toastUndo } from "@/components/fx";

const MODEL_LABEL: Record<PricingModel, string> = { flat: "Flat monthly", seat: "Per seat", usage: "Metered usage" };

export default function Plans() {
  const store = useStore();
  const { state, addPlan } = store;
  const cur = state.settings.currency;
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", model: "flat" as PricingModel, price: "49", unit: "workspace", features: "" });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!(Number(form.price) > 0)) { setError("Price must be above zero — free plans belong in a trial, not the catalogue."); return; }
    if (state.plans.some((p) => p.name.toLowerCase() === form.name.trim().toLowerCase())) { setError(`A plan called ${form.name} already exists.`); return; }
    setError("");
    addPlan({
      name: form.name, model: form.model, price: Number(form.price), unit: form.unit, interval: "month",
      features: form.features.split(",").map((f) => f.trim()).filter(Boolean),
    });
    setForm({ name: "", model: "flat", price: "49", unit: "workspace", features: "" });
    toast(`${form.name} plan created — ready to subscribe`);
    setOpen(false);
  }
  const subsOn = (planId: string) => state.subscriptions.filter((s) => s.planId === planId && s.status === "active").length;

  return (
    <>
      <div className="page-head">
        <div><h1>Products &amp; plans</h1><p>Flat, per-seat and metered pricing — mix models on one customer</p></div>
        <button className="btn btn-primary" onClick={() => setOpen(true)}>Add plan <span className="arr">+</span></button>
      </div>
      <div className="cards">
        {state.plans.map((p) => (
          <article className="card" key={p.id}>
            <p className="tag">{MODEL_LABEL[p.model]}</p>
            <h3 style={{ fontSize: "1.25rem", marginTop: 6 }}>{p.name}</h3>
            <p className="price" style={{ fontSize: "1.7rem" }}>
              {p.price < 0.01 ? `$${p.price}` : money(p.price, cur)}<small> / {p.unit} / {p.interval}</small>
            </p>
            <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <p><Badge tone={p.active ? "green" : "grey"}>{p.active ? `${subsOn(p.id)} active` : "archived"}</Badge> <span style={{ color: "var(--muted)", fontSize: ".88rem" }}>subscriptions</span></p>
            <div className="row-actions" style={{ justifyContent: "flex-start", marginTop: 12 }}>
              <button className="btn btn-outline btn-sm" onClick={() => {
                const v = prompt(`New price for ${p.name} (${cur} per ${p.unit})`, String(p.price));
                if (v === null) return;
                const price = Number(v);
                if (!(price > 0)) { toast("Price must be above zero — nothing changed"); return; }
                const before = store.snapshot();
                store.updatePlan(p.id, { price });
                toastUndo(`${p.name} now ${price} / ${p.unit} — MRR recalculated`, () => store.restore(before));
              }}>Edit price</button>
              <button className="btn btn-ghost btn-sm" onClick={() => {
                const before = store.snapshot();
                store.updatePlan(p.id, { active: !p.active });
                toastUndo(p.active ? `${p.name} archived — existing subscribers keep it` : `${p.name} back in the catalogue`, () => store.restore(before));
              }}>{p.active ? "Archive" : "Restore"}</button>
            </div>
          </article>
        ))}
      </div>

      {open && (
        <Modal title="Add plan" onClose={() => setOpen(false)}>
          <form onSubmit={submit}>
            <Field label="Plan name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Pro Seats" /></Field>
            <div className="form-grid">
              <Field label="Pricing model">
                <select value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value as PricingModel })}>
                  <option value="flat">Flat monthly</option>
                  <option value="seat">Per seat</option>
                  <option value="usage">Metered usage</option>
                </select>
              </Field>
              <Field label="Price (USD)"><input required type="number" min="0" step="any" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
            </div>
            <Field label="Unit"><input required value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="seat, workspace, API call…" /></Field>
            <Field label="Features (comma separated)"><input value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder="Unlimited invoices, Audit log" /></Field>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="modal-actions">
              <button className="btn btn-primary" type="submit">Add plan</button>
              <button className="btn btn-outline" type="button" onClick={() => setOpen(false)}>Cancel</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
