"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { toast } from "./fx";
import { customerName, planName, displayStatus, invoiceBalance, money, fmtDate } from "@/lib/data";

const NAV = [
  { href: "/app", label: "Dashboard", short: "Home" },
  { href: "/app/customers", label: "Customers", short: "Clients" },
  { href: "/app/plans", label: "Products & plans", short: "Plans" },
  { href: "/app/subscriptions", label: "Subscriptions", short: "Subs" },
  { href: "/app/usage", label: "Usage meter", short: "Usage" },
  { href: "/app/invoices", label: "Invoices", short: "Bills" },
  { href: "/app/settings", label: "Settings", short: "Setup" },
];

interface Note { id: string; title: string; body: string; href: string; tone: string; }

export default function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, resetDemo, markNotificationsRead } = useStore();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  useEffect(() => {
    const ok = localStorage.getItem("billforge-auth") === "demo";
    setAuthed(ok);
    if (!ok) router.replace("/login");
  }, [router]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setCmdOpen((o) => !o); }
      if (e.key === "Escape") { setCmdOpen(false); setBellOpen(false); }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  const notes = useMemo<Note[]>(() => {
    const out: Note[] = [];
    state.invoices.forEach((inv) => {
      const st = displayStatus(inv);
      if (st === "overdue") out.push({ id: `over-${inv.id}-${inv.dunning.length}`, title: `${inv.number} is overdue`, body: `${customerName(state, inv.customerId)} owes ${money(invoiceBalance(inv), state.settings.currency)} since ${fmtDate(inv.due)}`, href: "/app/invoices", tone: "red" });
      if (st === "partial") out.push({ id: `part-${inv.id}-${inv.payments.length}`, title: `${inv.number} part-paid`, body: `${money(invoiceBalance(inv), state.settings.currency)} still open from ${customerName(state, inv.customerId)}`, href: "/app/invoices", tone: "amber" });
      if (st === "draft") out.push({ id: `draft-${inv.id}`, title: `Draft ${inv.number} unsent`, body: inv.memo ?? `For ${customerName(state, inv.customerId)}`, href: "/app/invoices", tone: "grey" });
    });
    state.subscriptions.filter((s) => s.status === "trialing").forEach((s) =>
      out.push({ id: `trial-${s.id}`, title: "Trial ending", body: `${customerName(state, s.customerId)} · ${planName(state, s.planId)} renews ${fmtDate(s.renews)}`, href: "/app/subscriptions", tone: "blue" }));
    return out;
  }, [state]);
  const unread = notes.filter((n) => !state.notificationsRead.includes(n.id));

  if (authed === null) return <div className="shell-loading">{"// loading the ledger…"}</div>;
  if (!authed) return null;

  const bell = (
    <div className="bell-wrap">
      <button className="icon-btn bell-btn" aria-label={`Notifications, ${unread.length} unread`} onClick={() => setBellOpen((o) => !o)}>
        🔔{unread.length > 0 && <span className="bell-count">{unread.length}</span>}
      </button>
      {bellOpen && (
        <div className="bell-pop" role="menu">
          <div className="bell-head">
            <strong>Needs attention</strong>
            {unread.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => { markNotificationsRead(notes.map((n) => n.id)); toast("All notifications marked read"); }}>
                Mark all read
              </button>
            )}
          </div>
          {notes.length === 0 && <p className="empty">Nothing needs attention. The ledger is quiet.</p>}
          {notes.map((n) => (
            <Link key={n.id} href={n.href} className={`bell-item ${state.notificationsRead.includes(n.id) ? "read" : ""}`}
              onClick={() => { markNotificationsRead([n.id]); setBellOpen(false); }}>
              <i className={`bell-dot dot-${n.tone}`} />
              <span><strong>{n.title}</strong><small>{n.body}</small></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Link href="/" className="brand"><span className="brand-mark">B</span> BillForge</Link>
          {bell}
        </div>
        <p className="sidebar-org">{state.settings.companyName}<span>Demo workspace · Dec 2026 · {state.settings.currency}</span></p>
        <button className="cmdk-btn" onClick={() => setCmdOpen(true)}>
          <span>Search customers, invoices…</span><kbd>⌘K</kbd>
        </button>
        <nav aria-label="Primary">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={pathname === n.href ? "nav-link active" : "nav-link"}>{n.label}</Link>
          ))}
        </nav>
        <div className="sidebar-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="https://images.unsplash.com/photo-1554224154-26032ffc0d07?q=80&w=700&auto=format&fit=crop" alt="Finance paperwork and calculator on a desk" loading="lazy" />
          <span>year-end close · in progress</span>
        </div>
        <div className="sidebar-foot">
          <button className="btn btn-ghost btn-sm" onClick={() => {
            if (confirm("Reset all demo data to the original seed?")) { resetDemo(); toast("Demo data reset to the December seed"); }
          }}>Reset demo data</button>
          <button className="btn btn-ghost btn-sm" onClick={() => { localStorage.removeItem("billforge-auth"); router.push("/login"); }}>Sign out</button>
        </div>
      </aside>
      <div className="shell-main">
        <header className="mobile-bar">
          <Link href="/" className="brand"><span className="brand-mark">B</span> BillForge</Link>
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button className="icon-btn" aria-label="Search" onClick={() => setCmdOpen(true)}>⌕</button>
            {bell}
            <span className="badge badge-amber"><i className="badge-dot" />Demo</span>
          </span>
        </header>
        <main className="content" key={pathname}>{children}</main>
        <nav className="bottom-nav" aria-label="Primary mobile">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={pathname === n.href ? "bottom-link active" : "bottom-link"}>{n.short}</Link>
          ))}
        </nav>
      </div>
      {cmdOpen && <CommandK onClose={() => setCmdOpen(false)} />}
    </div>
  );
}

function CommandK({ onClose }: { onClose: () => void }) {
  const { state } = useStore();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const all = [
      ...state.customers.map((c) => ({ kind: "Customer", title: c.company, sub: `${c.name} · ${c.country} · ${c.paymentMethod}`, href: "/app/customers" })),
      ...state.invoices.map((i) => ({ kind: "Invoice", title: i.number, sub: `${customerName(state, i.customerId)} · ${displayStatus(i)} · ${money(invoiceBalance(i), state.settings.currency)} open`, href: "/app/invoices" })),
      ...state.subscriptions.map((s) => ({ kind: "Subscription", title: `${customerName(state, s.customerId)} — ${planName(state, s.planId)}`, sub: `${s.status} · renews ${fmtDate(s.renews)}`, href: "/app/subscriptions" })),
      ...state.plans.map((p) => ({ kind: "Plan", title: p.name, sub: `${p.model} · ${p.price} / ${p.unit}`, href: "/app/plans" })),
      { kind: "Page", title: "Settings", sub: "Company, currency, invoice prefix, terms", href: "/app/settings" },
      { kind: "Page", title: "Usage meter", sub: "Record or import usage events", href: "/app/usage" },
    ];
    return (needle ? all.filter((r) => `${r.kind} ${r.title} ${r.sub}`.toLowerCase().includes(needle)) : all).slice(0, 9);
  }, [q, state]);

  function go(href: string) { onClose(); router.push(href); }

  return (
    <div className="modal-backdrop cmdk-backdrop" onClick={onClose} role="presentation">
      <div className="cmdk" role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()}>
        <input ref={inputRef} value={q} placeholder="Search Fjordline, BF-2026-1019, Seat Ledger…"
          onChange={(e) => { setQ(e.target.value); setIdx(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(results.length - 1, i + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(0, i - 1)); }
            if (e.key === "Enter" && results[idx]) go(results[idx].href);
          }} aria-label="Search the ledger" />
        <div className="cmdk-list">
          {results.length === 0 && <p className="empty">No matches for “{q}”. Try a company, invoice number or plan.</p>}
          {results.map((r, i) => (
            <button key={`${r.kind}-${r.title}-${i}`} className={`cmdk-item ${i === idx ? "on" : ""}`}
              onMouseEnter={() => setIdx(i)} onClick={() => go(r.href)}>
              <span className="cmdk-kind">{r.kind}</span>
              <span className="cmdk-main"><strong>{r.title}</strong><small>{r.sub}</small></span>
              <span className="arr">→</span>
            </button>
          ))}
        </div>
        <p className="cmdk-foot">↑↓ to move · Enter to open · Esc to close</p>
      </div>
    </div>
  );
}
