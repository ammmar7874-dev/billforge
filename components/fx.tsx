"use client";
import { ReactNode, useEffect, useRef, useState } from "react";

/** Scroll reveal — fades/rises once when it enters the viewport. */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }),
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={`reveal ${seen ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Animated number. Counts up on mount and rolls smoothly whenever
 * the value changes (MRR recalc, slider pricing, invoice totals).
 */
export function CountUp({
  value, format, formatType, duration = 1100, className = "",
}: {
  value: number;
  format?: (n: number) => string;
  /** Serializable alternative for server components. */
  formatType?: "money0" | "money" | "num";
  duration?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { setDisplay(value); fromRef.current = value; return; }
    const from = fromRef.current;
    if (from === value) { setDisplay(value); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const v = from + (value - from) * easeOut(t);
      setDisplay(v);
      fromRef.current = v;
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration]);

  const byType: Record<string, (n: number) => string> = {
    money0: (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }),
    money: (n) => n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    num: (n) => Math.round(n).toLocaleString("en-US"),
  };
  const fmt = format ?? (formatType ? byType[formatType] : byType.num);
  return <span className={`countup ${className}`}>{fmt(display)}</span>;
}

/** Fire a toast from anywhere: toast("Invoice marked paid") */
export function toast(message: string) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("billforge-toast", { detail: message }));
  }
}

const undoRegistry = new Map<string, () => void>();
/** Toast with an Undo button that runs `undo` when clicked. */
export function toastUndo(message: string, undo: () => void) {
  if (typeof window === "undefined") return;
  const id = Math.random().toString(36).slice(2);
  undoRegistry.set(id, undo);
  window.dispatchEvent(new CustomEvent("billforge-toast", { detail: { message, undoId: id } }));
  setTimeout(() => undoRegistry.delete(id), 8000);
}
export function runUndo(id: string) {
  const fn = undoRegistry.get(id);
  if (fn) { fn(); undoRegistry.delete(id); }
}
