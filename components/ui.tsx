"use client";
import { ReactNode, useEffect, useState } from "react";
import { CountUp } from "./fx";

export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}><i className="badge-dot" />{children}</span>;
}
export const statusTone = (s: string) =>
  s === "active" || s === "paid" ? "green" : s === "trialing" || s === "trial" || s === "open" || s === "partial" ? "blue" :
  s === "overdue" || s === "cancelled" || s === "churned" ? "red" : s === "paused" || s === "draft" ? "amber" : "grey";

/** Stat card; pass `numeric` + `format` for an animated count-up / roll. */
export function Stat({
  label, value, sub, numeric, format, index = 0,
}: {
  label: string; value: string; sub?: string;
  numeric?: number; format?: (n: number) => string; index?: number;
}) {
  return (
    <div className="stat" style={{ animationDelay: `${index * 90}ms` }}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">
        {numeric !== undefined ? <CountUp value={numeric} format={format} /> : value}
      </p>
      {sub && <p className="stat-sub">{sub}</p>}
      <span className="stat-edge" aria-hidden="true" />
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", fn); document.body.style.overflow = ""; };
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Right-side drawer — invoice detail slides in like a printed sheet. */
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", fn); document.body.style.overflow = ""; };
  }, [onClose]);
  return (
    <div className="modal-backdrop drawer-backdrop" onClick={onClose} role="presentation">
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </aside>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

/** PAID stamp that pops onto an invoice. */
export function PaidStamp({ show }: { show: boolean }) {
  if (!show) return null;
  return <span className="paid-stamp" aria-label="Paid">PAID</span>;
}

interface ToastItem { id: number; message: string; undoId?: string; }
export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const fn = (e: Event) => {
      const detail = (e as CustomEvent<string | { message: string; undoId?: string }>).detail;
      const message = typeof detail === "string" ? detail : detail.message;
      const undoId = typeof detail === "string" ? undefined : detail.undoId;
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev.slice(-2), { id, message, undoId }]);
      setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), undoId ? 8000 : 3400);
    };
    window.addEventListener("billforge-toast", fn);
    return () => window.removeEventListener("billforge-toast", fn);
  }, []);
  return (
    <div className="toast-host" aria-live="polite">
      {items.map((t) => (
        <div className="toast" key={t.id}>
          <span className="toast-mark">✓</span>{t.message}
          {t.undoId && (
            <button className="toast-undo" onClick={() => {
              import("./fx").then((m) => m.runUndo(t.undoId!));
              setItems((prev) => prev.filter((x) => x.id !== t.id));
            }}>Undo</button>
          )}
        </div>
      ))}
    </div>
  );
}
