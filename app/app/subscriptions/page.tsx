"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { customerName, planName, subscriptionMonthly, money, money0, metrics, fmtDate, SubStatus } from "@/lib/data";
import { Badge, statusTone, Modal, Field } from "@/components/ui";
import { CountUp, toast, toastUndo } from "@/components/fx";

export default function Subscriptions() {
  const store = useStore();
  const { state } = store;
  const cur = state.settings.currency;
  const m = metrics(state);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [changeId, setChangeId] = useState<string | null>(null);
  const [newPlanId, setNewPlanId] = useState("");
  const [seats, setSeats] = useState("1");

  const order: Record<SubStatus, number> = { active: 0, trialing: 1, paused: 2, cancelled: 3 };
  const rows = useMemo(() => [...state.subscriptions]
    .filter((s) => (filter === "all" || s.status === filter) &&
      `${customerName(state, s.customerId)} ${planName(state, s.planId)}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => order[a.status] - order[b.status] || subscriptionMonthly(state, b) - subscriptionMonthly(state, a)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, q, filter]);

  const changing = state.subscriptions.find((s) => s.id === changeId);
  const targetPlan = state.plans.find((p) => p.id === (newPlanId || changing?.planId));
  const pro = changing && targetPlan ? store.prorationFor(changing.id, targetPlan.id, Number(seats) || 1) : null;

  function change(id: string, status: SubStatus, label: string) {
    const before = store.snapshot();
    store.setSubStatus(id, status);
    toastUndo(label, () => store.restore(before));
  }

  function confirmChange() {
    if (!changing || !targetPlan || !pro) return;
    const before = store.snapshot();
    const result = store.changePlan(changing.id, targetPlan.id, Number(seats) || 1);
    setChangeId(null);
    if (result) {
      toastUndo(
        `${customerName(state, changing.customerId)} moved to ${targetPlan.name} — prorated invoice issued, net ${money(result.net, cur)} before tax`,
        () => store.restore(before));
    }
  }

  return (
    <>
      <div className="page-head">
        <div><h1>Subscriptions</h1><p>Pause, resume, or change plan mid-cycle — proration is shown before you commit</p></div>
      </div>

      <div className="mrr-banner">
        <div>
          <p className="lbl">Monthly recurring revenue</p>
          <div className="val"><CountUp value={m.mrr} format={(n) => money(n, cur)} duration={800} /></div>
        </div>
        <p className="note">
          {money0(m.arr, cur)} ARR run-rate across {m.activeSubs} active subscriptions.
          Metered plans annualise December-to-date usage, so this number breathes as events land.
        </p>
      </div>

      <section className="panel">
        <div className="toolbar">
          <input className="search" type="search" placeholder="Search customer or plan…" value={q}
            onChange={(e) => setQ(e.target.value)} aria-label="Search subscriptions" />
          <div className="chip-row" role="group" aria-label="Filter by status">
            {["all", "active", "trialing", "paused", "cancelled"].map((f) => (
              <button key={f} className={`chip ${filter === f ? "on" : ""}`} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
        </div>
        <div className="table-wrap" style={{ marginTop: 14 }}>
          <table>
            <thead><tr><th>Customer</th><th>Plan</th><th>Status</th><th>Renews</th><th className="right">Monthly value</th><th className="right">Actions</th></tr></thead>
            <tbody>
              {rows.map((s) => {
                const plan = state.plans.find((p) => p.id === s.planId);
                const who = customerName(state, s.customerId);
                const what = planName(state, s.planId);
                return (
                  <tr key={s.id}>
                    <td><span className="main">{who}</span><div className="small">Since {fmtDate(s.started)}</div></td>
                    <td>{what}<div className="small">{plan?.model === "seat" ? `${s.seats} seats × ${money(plan.price, cur)}` : plan?.model === "usage" ? "Metered" : "Flat"}</div></td>
                    <td><Badge tone={statusTone(s.status)}>{s.status}</Badge></td>
                    <td>{fmtDate(s.renews)}</td>
                    <td className="right"><strong><CountUp value={subscriptionMonthly(state, s)} format={(n) => money(n, cur)} duration={700} /></strong></td>
                    <td>
                      <div className="row-actions">
                        {s.status !== "cancelled" && (
                          <button className="btn btn-outline btn-sm" onClick={() => { setChangeId(s.id); setNewPlanId(s.planId); setSeats(String(s.seats)); }}>Change plan</button>
                        )}
                        {(s.status === "active" || s.status === "trialing") && (
                          <button className="btn btn-outline btn-sm" onClick={() => change(s.id, "paused", `${what} paused for ${who} — MRR updated`)}>Pause</button>
                        )}
                        {s.status === "paused" && (
                          <button className="btn btn-primary btn-sm" onClick={() => change(s.id, "active", `${what} resumed for ${who}`)}>Resume</button>
                        )}
                        {s.status !== "cancelled" && (
                          <button className="btn btn-ghost btn-sm" onClick={() => {
                            if (confirm(`Cancel ${what} for ${who}? They keep access until ${fmtDate(s.renews)}.`)) change(s.id, "cancelled", `${what} cancelled for ${who}`);
                          }}>Cancel</button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <p className="empty">No {filter === "all" ? "" : filter} subscriptions match “{q}”.</p>}
        </div>
      </section>

      {changing && targetPlan && pro && (
        <Modal title={`Change plan — ${customerName(state, changing.customerId)}`} onClose={() => setChangeId(null)}>
          <Field label="New plan">
            <select value={targetPlan.id} onChange={(e) => setNewPlanId(e.target.value)}>
              {state.plans.filter((p) => p.active).map((p) => (
                <option key={p.id} value={p.id}>{p.name} — {p.model === "usage" ? `$${p.price} / ${p.unit}` : `${money(p.price, cur)} / ${p.unit}`}</option>
              ))}
            </select>
          </Field>
          {targetPlan.model === "seat" && (
            <Field label="Seats">
              <input type="number" min="1" max="500" value={seats} onChange={(e) => setSeats(e.target.value)} />
            </Field>
          )}
          <div className="proration-box" aria-live="polite">
            <p className="kicker">Proration — {pro.daysLeft} of {pro.daysInCycle} days left in this cycle</p>
            <div className="ledger-rows">
              <div><span>Credit for unused {planName(state, changing.planId)}</span><strong>−{money(pro.credit, cur)}</strong></div>
              <div><span>{targetPlan.name} for the remaining {pro.daysLeft} days</span><strong>{money(pro.charge, cur)}</strong></div>
              <div className="proration-net"><span>Net on the invoice we issue now (before tax)</span><strong>{money(pro.net, cur)}</strong></div>
            </div>
            <p className="small">
              Example maths: monthly price × {pro.daysLeft}/{pro.daysInCycle}. The invoice carries both
              lines separately, so the customer can audit it — no silent netting.
            </p>
          </div>
          <div className="modal-actions">
            <button className="btn btn-primary" onClick={confirmChange} disabled={targetPlan.id === changing.planId && Number(seats) === changing.seats}>
              Confirm change &amp; issue invoice
            </button>
            <button className="btn btn-outline" onClick={() => setChangeId(null)}>Keep current plan</button>
          </div>
        </Modal>
      )}
    </>
  );
}
