"use client";
import { FormEvent, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { METERS, customerName, money, num, fmtDate } from "@/lib/data";
import { Field } from "@/components/ui";
import { CountUp, toast, toastUndo } from "@/components/fx";

const SLIDER_MAX: Record<string, number> = {
  api_calls: 2_000_000,
  ai_tokens: 60_000_000,
  storage_gb: 10_000,
  emails: 100_000,
};

export default function Usage() {
  const store = useStore();
  const { state, recordUsage } = store;
  const cur = state.settings.currency;
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const [customerId, setCustomerId] = useState(state.customers[0]?.id ?? "");
  const [meter, setMeter] = useState("api_calls");
  const [quantity, setQuantity] = useState("250000");
  const [done, setDone] = useState("");

  const totals = useMemo(() => Object.entries(METERS).map(([key, meta]) => {
    const qty = state.usage.filter((u) => u.meter === key).reduce((s, u) => s + u.quantity, 0);
    return { key, ...meta, qty, revenue: qty * meta.pricePerUnit };
  }), [state.usage]);
  const maxRevenue = Math.max(...totals.map((t) => t.revenue), 1);

  const events = [...state.usage].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const qtyNum = Number(quantity || 0);
  const preview = qtyNum * (METERS[meter]?.pricePerUnit ?? 0);
  const sliderMax = SLIDER_MAX[meter] ?? 1_000_000;
  const fillPct = Math.min(100, (qtyNum / sliderMax) * 100);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!customerId || !qtyNum || qtyNum <= 0) return;
    recordUsage(customerId, meter, qtyNum);
    const msg = `Recorded ${num(qtyNum)} ${METERS[meter].unit} for ${customerName(state, customerId)} — ${money(preview, cur)} added to unbilled usage.`;
    setDone(msg);
    toast(`${money(preview, cur)} of usage priced for ${customerName(state, customerId)}`);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Usage meter</h1>
          <p>Events are priced the moment they are recorded</p>
        </div>
      </div>
      {done && <p className="success" role="status">{done}</p>}

      <div className="meter-grid" style={{ marginBottom: 20 }}>
        {totals.map((t) => (
          <div className="meter-card" key={t.key}>
            <strong>{t.label}</strong>
            <p className="big">
              <CountUp value={t.qty} format={(n) => num(Math.round(n))} duration={900} />{" "}
              <span style={{ fontSize: ".85rem", color: "#9a927c" }}>{t.unit}</span>
            </p>
            <p>{money(t.revenue, cur)} billed value · ${t.pricePerUnit} per {t.unit.replace(/s$/, "")}</p>
            <div className="usage-bar" aria-hidden="true">
              <i style={{ width: `${Math.max(4, (t.revenue / maxRevenue) * 100)}%` }} />
            </div>
          </div>
        ))}
      </div>

      <section className="panel">
        <h2>Record a usage event</h2>
        <p className="panel-sub">
          In production your product sends this to <code>POST /usage-events</code> on the FastAPI
          service. Here it writes to demo storage — drag the slider and watch it price itself.
        </p>
        <form onSubmit={submit}>
          <div className="form-grid">
            <Field label="Customer">
              <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
                {state.customers.filter((c) => c.status !== "churned").map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
              </select>
            </Field>
            <Field label="Meter">
              <select value={meter} onChange={(e) => setMeter(e.target.value)}>
                {Object.entries(METERS).map(([key, meta]) => <option key={key} value={key}>{meta.label} — ${meta.pricePerUnit} / unit</option>)}
              </select>
            </Field>
          </div>

          <div className="mrr-banner" style={{ marginBottom: 22 }}>
            <div style={{ flex: "1 1 320px", position: "relative", zIndex: 1 }}>
              <p className="lbl">Quantity · {METERS[meter].unit}</p>
              <div className="val" style={{ fontSize: "2rem" }}>
                <CountUp value={qtyNum} format={(n) => num(Math.round(n))} duration={350} />
              </div>
              <div className="meter-track" aria-hidden="true" style={{ margin: "16px 0 4px" }}>
                <div className="meter-fill" style={{ width: `${fillPct}%` }} />
              </div>
              <input
                className="gold-range"
                type="range"
                min={0}
                max={sliderMax}
                step={Math.max(1, Math.round(sliderMax / 400))}
                value={Math.min(qtyNum, sliderMax)}
                onChange={(e) => setQuantity(e.target.value)}
                aria-label={`Quantity in ${METERS[meter].unit}`}
              />
            </div>
            <div style={{ textAlign: "right", position: "relative", zIndex: 1 }}>
              <p className="lbl">This event prices at</p>
              <div className="val" style={{ color: "var(--gold-2)" }}>
                <CountUp value={preview} format={(n) => money(n, cur)} duration={350} />
              </div>
              <p className="note" style={{ margin: "6px 0 0" }}>${METERS[meter].pricePerUnit} per {METERS[meter].unit.replace(/s$/, "")}</p>
            </div>
          </div>

          <Field label={`Exact quantity (${METERS[meter].unit})`}>
            <input type="number" min="1" step="any" required value={quantity} onChange={(e) => setQuantity(e.target.value)} />
          </Field>
          <button className="btn btn-primary" type="submit">Record usage <span className="arr">→</span></button>
        </form>
      </section>


      <section className="panel">
        <h2>Import a batch</h2>
        <p className="panel-sub">
          Paste rows as <code>company, meter, quantity</code> — one per line. Meters: api_calls, ai_tokens,
          storage_gb, emails. Bad rows are reported, good rows still land.
        </p>
        <Field label="CSV rows">
          <textarea rows={4} value={importText} onChange={(e) => setImportText(e.target.value)}
            placeholder={"Fjordline Metrics AB, api_calls, 48213\nTiffinStack Technologies, ai_tokens, 1904550"} />
        </Field>
        {importError && <p className="form-error" role="alert">{importError}</p>}
        <span style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={() => {
            const rows: { customerId: string; meter: string; quantity: number }[] = [];
            const problems: string[] = [];
            importText.split("\n").map((l) => l.trim()).filter(Boolean).forEach((line, i) => {
              const [company, meterKey, qtyRaw] = line.split(",").map((x) => x?.trim());
              const cust = state.customers.find((c) => c.company.toLowerCase() === (company ?? "").toLowerCase());
              const qty = Number((qtyRaw ?? "").replace(/_/g, ""));
              if (!cust) problems.push(`line ${i + 1}: unknown company "${company}"`);
              else if (!METERS[meterKey]) problems.push(`line ${i + 1}: unknown meter "${meterKey}"`);
              else if (!(qty > 0)) problems.push(`line ${i + 1}: quantity must be above zero`);
              else rows.push({ customerId: cust.id, meter: meterKey, quantity: qty });
            });
            if (!rows.length) { setImportError(problems.join(" · ") || "Nothing to import — paste at least one row."); return; }
            const before = store.snapshot();
            const n = store.importUsage(rows, "csv import");
            const value = rows.reduce((s, r) => s + r.quantity * METERS[r.meter].pricePerUnit, 0);
            setImportText("");
            setImportError(problems.length ? `Imported ${n}; skipped: ${problems.join(" · ")}` : "");
            toastUndo(`${n} usage events imported — ${money(value, cur)} priced`, () => store.restore(before));
          }}>Import rows</button>
          <button className="btn btn-outline" onClick={() => {
            const before = store.snapshot();
            const pool = state.customers.filter((c) => c.status === "active");
            const rows = pool.map((c, i) => {
              const meterKey = ["api_calls", "ai_tokens", "emails", "storage_gb"][i % 4];
              const base = meterKey === "ai_tokens" ? 2_400_000 : meterKey === "api_calls" ? 96_000 : meterKey === "emails" ? 7_300 : 380;
              return { customerId: c.id, meter: meterKey, quantity: Math.round(base * (0.72 + Math.random() * 0.61)) };
            });
            const n = store.importUsage(rows, "simulated batch");
            const value = rows.reduce((s, r) => s + r.quantity * METERS[r.meter].pricePerUnit, 0);
            toastUndo(`Simulated ${n} events across ${pool.length} customers — ${money(value, cur)} priced`, () => store.restore(before));
          }}>Generate a day of usage</button>
          <button className="btn btn-dark" onClick={() => {
            const before = store.snapshot();
            const number = store.createDraftFromUnbilled(customerId);
            if (number) toastUndo(`Draft ${number} created from December unbilled usage for ${customerName(state, customerId)}`, () => store.restore(before));
            else toast(`No December usage on file for ${customerName(state, customerId)} yet`);
          }}>Draft invoice from unbilled</button>
        </span>
      </section>

      <section className="panel">
        <h2>Recent events</h2>
        <p className="panel-sub">Newest first — every row already priced.</p>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Date</th><th>Customer</th><th>Meter</th><th className="right">Quantity</th><th className="right">Priced at</th></tr></thead>
            <tbody>
              {events.map((u) => (
                <tr key={u.id}>
                  <td>{fmtDate(u.date)}</td>
                  <td><span className="main">{customerName(state, u.customerId)}</span></td>
                  <td>{METERS[u.meter]?.label ?? u.meter}<div className="small">{u.source ?? "api"}</div></td>
                  <td className="right mono">{num(u.quantity)}</td>
                  <td className="right"><strong>{money(u.quantity * (METERS[u.meter]?.pricePerUnit ?? 0), cur)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
