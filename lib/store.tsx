"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState, ReactNode } from "react";
import {
  BillForgeState, Customer, Plan, Invoice, Settings, SubStatus, UsageEvent,
  seed, uid, METERS, subscriptionMonthly, planName, customerName,
  invoiceBalance, nextInvoiceNumber, todayISO,
} from "./data";

const KEY = "billforge-demo-v3";

export interface Proration {
  daysLeft: number; daysInCycle: number; credit: number; charge: number; net: number;
}

interface Store {
  state: BillForgeState;
  ready: boolean;
  addCustomer: (c: Omit<Customer, "id" | "since" | "status">) => void;
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  addPlan: (p: Omit<Plan, "id" | "active" | "features"> & { features: string[] }) => void;
  updatePlan: (id: string, patch: Partial<Plan>) => void;
  setSubStatus: (id: string, status: SubStatus) => void;
  changePlan: (subId: string, newPlanId: string, seats: number) => Proration | null;
  prorationFor: (subId: string, newPlanId: string, seats: number) => Proration | null;
  recordUsage: (customerId: string, meter: string, quantity: number, source?: string) => void;
  importUsage: (rows: { customerId: string; meter: string; quantity: number }[], source: string) => number;
  createInvoiceFromSubscription: (subId: string) => string | null;
  createDraftFromUnbilled: (customerId: string) => string | null;
  recordPayment: (invoiceId: string, amount: number, method: string, note: string) => boolean;
  issueCreditNote: (invoiceId: string, amount: number, reason: string) => string | null;
  retryDunning: (invoiceId: string) => string;
  sendInvoice: (invoiceId: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  markNotificationsRead: (ids: string[]) => void;
  snapshot: () => BillForgeState;
  restore: (s: BillForgeState) => void;
  resetDemo: () => void;
}
const Ctx = createContext<Store | null>(null);

function monthlyOf(state: BillForgeState, planId: string, seats: number, customerId: string) {
  const plan = state.plans.find((p) => p.id === planId);
  if (!plan) return 0;
  if (plan.model === "flat") return plan.price;
  if (plan.model === "seat") return plan.price * seats;
  return subscriptionMonthly(state, { id: "tmp", customerId, planId, status: "active", seats, started: todayISO(), renews: todayISO() });
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BillForgeState>(seed);
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setState({ ...seed, ...parsed, settings: { ...seed.settings, ...(parsed.settings ?? {}) } });
      }
    } catch { /* keep seed */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ } }
  }, [state, ready]);

  const store = useMemo<Store>(() => {
    const prorationFor: Store["prorationFor"] = (subId, newPlanId, seats) => {
      const s = stateRef.current;
      const sub = s.subscriptions.find((x) => x.id === subId);
      if (!sub) return null;
      const renews = new Date(sub.renews + "T00:00:00");
      const now = new Date();
      const daysLeft = Math.max(0, Math.ceil((renews.getTime() - now.getTime()) / 86400000));
      const daysInCycle = 30;
      const frac = Math.min(1, daysLeft / daysInCycle);
      const credit = Math.round(monthlyOf(s, sub.planId, sub.seats, sub.customerId) * frac * 100) / 100;
      const charge = Math.round(monthlyOf(s, newPlanId, seats, sub.customerId) * frac * 100) / 100;
      return { daysLeft, daysInCycle, credit, charge, net: Math.round((charge - credit) * 100) / 100 };
    };

    return {
      state, ready, prorationFor,
      snapshot: () => JSON.parse(JSON.stringify(stateRef.current)) as BillForgeState,
      restore: (s) => setState(s),
      addCustomer: (c) => setState((s) => ({ ...s, customers: [{ ...c, id: uid("cus"), status: "active", since: todayISO() }, ...s.customers] })),
      updateCustomer: (id, patch) => setState((s) => ({ ...s, customers: s.customers.map((c) => c.id === id ? { ...c, ...patch } : c) })),
      addPlan: (p) => setState((s) => ({ ...s, plans: [{ ...p, id: uid("plan"), active: true }, ...s.plans] })),
      updatePlan: (id, patch) => setState((s) => ({ ...s, plans: s.plans.map((p) => p.id === id ? { ...p, ...patch } : p) })),
      setSubStatus: (id, status) => setState((s) => ({ ...s, subscriptions: s.subscriptions.map((x) => x.id === id ? { ...x, status } : x) })),
      changePlan: (subId, newPlanId, seats) => {
        const s = stateRef.current;
        const sub = s.subscriptions.find((x) => x.id === subId);
        const pro = prorationFor(subId, newPlanId, seats);
        if (!sub || !pro) return null;
        const cust = s.customers.find((c) => c.id === sub.customerId);
        const number = nextInvoiceNumber(s);
        const due = new Date(Date.now() + (cust?.termsDays ?? s.settings.paymentTermsDays) * 86400000);
        const inv: Invoice = {
          id: uid("inv"), number, customerId: sub.customerId, issued: todayISO(),
          due: due.toISOString().slice(0, 10), status: "open", taxRate: cust?.taxRate ?? 0,
          memo: `Plan change ${planName(s, sub.planId)} → ${planName(s, newPlanId)}, prorated ${pro.daysLeft} of ${pro.daysInCycle} days`,
          payments: [], creditNotes: [], dunning: [],
          lines: [
            { description: `${planName(s, newPlanId)} — prorated, ${pro.daysLeft} days to ${sub.renews}`, quantity: 1, unitPrice: pro.charge },
            { description: `Unused ${planName(s, sub.planId)} — credit, ${pro.daysLeft} days`, quantity: 1, unitPrice: -pro.credit },
          ],
        };
        setState((prev) => ({
          ...prev,
          subscriptions: prev.subscriptions.map((x) => x.id === subId ? { ...x, planId: newPlanId, seats, status: "active" } : x),
          invoices: [inv, ...prev.invoices],
        }));
        return pro;
      },
      recordUsage: (customerId, meter, quantity, source = "manual") => setState((s) => ({
        ...s, usage: [{ id: uid("use"), customerId, meter, quantity, date: todayISO(), source }, ...s.usage],
      })),
      importUsage: (rows, source) => {
        const events: UsageEvent[] = rows.map((r) => ({ id: uid("use"), ...r, date: todayISO(), source }));
        setState((s) => ({ ...s, usage: [...events, ...s.usage] }));
        return events.length;
      },
      createInvoiceFromSubscription: (subId) => {
        const s = stateRef.current;
        const sub = s.subscriptions.find((x) => x.id === subId);
        if (!sub) return null;
        const plan = s.plans.find((p) => p.id === sub.planId);
        const cust = s.customers.find((c) => c.id === sub.customerId);
        const amount = subscriptionMonthly(s, sub);
        const now = new Date();
        const due = new Date(now.getTime() + (cust?.termsDays ?? s.settings.paymentTermsDays) * 86400000);
        const number = nextInvoiceNumber(s);
        const lines = plan?.model === "usage"
          ? [{ description: `${planName(s, sub.planId)} — metered usage (${METERS[plan.id === "plan_ai" ? "ai_tokens" : "api_calls"].label.toLowerCase()})`, quantity: 1, unitPrice: Math.round(amount * 100) / 100 }]
          : [{ description: `${planName(s, sub.planId)} — ${now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}${plan?.model === "seat" ? ` (${sub.seats} seats)` : ""}`, quantity: plan?.model === "seat" ? sub.seats : 1, unitPrice: plan?.price ?? amount }];
        const inv: Invoice = {
          id: uid("inv"), number, customerId: sub.customerId, issued: todayISO(),
          due: due.toISOString().slice(0, 10), status: "open", taxRate: cust?.taxRate ?? 0,
          payments: [], creditNotes: [], dunning: [], lines,
        };
        setState((prev) => ({ ...prev, invoices: [inv, ...prev.invoices] }));
        return number;
      },
      createDraftFromUnbilled: (customerId) => {
        const s = stateRef.current;
        const cust = s.customers.find((c) => c.id === customerId);
        const dec = s.usage.filter((u) => u.customerId === customerId && u.date.startsWith("2026-12"));
        if (!cust || !dec.length) return null;
        const byMeter = new Map<string, number>();
        dec.forEach((u) => byMeter.set(u.meter, (byMeter.get(u.meter) ?? 0) + u.quantity));
        const number = nextInvoiceNumber(s);
        const inv: Invoice = {
          id: uid("inv"), number, customerId, issued: todayISO(),
          due: new Date(Date.now() + cust.termsDays * 86400000).toISOString().slice(0, 10),
          status: "draft", taxRate: cust.taxRate, payments: [], creditNotes: [], dunning: [],
          memo: "Draft from December unbilled usage — review before sending",
          lines: [...byMeter.entries()].map(([meter, qty]) => ({
            description: `${METERS[meter].label} — December to date`, quantity: qty, unitPrice: METERS[meter].pricePerUnit,
          })),
        };
        setState((prev) => ({ ...prev, invoices: [inv, ...prev.invoices] }));
        return number;
      },
      recordPayment: (invoiceId, amount, method, note) => {
        const s = stateRef.current;
        const inv = s.invoices.find((i) => i.id === invoiceId);
        if (!inv || amount <= 0 || amount > invoiceBalance(inv) + 0.005) return false;
        setState((prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) => i.id === invoiceId ? {
            ...i,
            payments: [...(i.payments ?? []), { id: uid("pay"), amount: Math.round(amount * 100) / 100, date: todayISO(), method, note }],
          } : i),
          customers: prev.customers.map((c) => c.id === inv.customerId ? { ...c, dunning: "—" } : c),
        }));
        return true;
      },
      issueCreditNote: (invoiceId, amount, reason) => {
        const s = stateRef.current;
        const inv = s.invoices.find((i) => i.id === invoiceId);
        if (!inv || amount <= 0 || amount > invoiceBalance(inv) + 0.005) return null;
        const count = s.invoices.flatMap((i) => i.creditNotes ?? []).length;
        const number = `CN-${new Date().getFullYear()}-${String(42 + count).padStart(4, "0")}`;
        setState((prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) => i.id === invoiceId ? {
            ...i, creditNotes: [...(i.creditNotes ?? []), { id: uid("cn"), number, amount: Math.round(amount * 100) / 100, reason, date: todayISO() }],
          } : i),
        }));
        return number;
      },
      retryDunning: (invoiceId) => {
        const s = stateRef.current;
        const inv = s.invoices.find((i) => i.id === invoiceId);
        if (!inv) return "";
        const cust = s.customers.find((c) => c.id === inv.customerId);
        const attempt = (inv.dunning?.length ?? 0) + 1;
        const result = attempt >= 4
          ? "final notice sent — account pauses in 7 days if unpaid"
          : `retry ${attempt} scheduled against ${cust?.paymentMethod ?? "card on file"}`;
        setState((prev) => ({
          ...prev,
          invoices: prev.invoices.map((i) => i.id === invoiceId ? {
            ...i, dunning: [...(i.dunning ?? []), { id: uid("dun"), date: todayISO(), action: `Dunning step ${attempt} — reminder + payment link to ${cust?.email ?? ""}`, result }],
          } : i),
          customers: prev.customers.map((c) => c.id === inv.customerId ? { ...c, dunning: result } : c),
        }));
        return result;
      },
      sendInvoice: (invoiceId) => setState((s) => ({
        ...s, invoices: s.invoices.map((i) => i.id === invoiceId && i.status === "draft" ? { ...i, status: "open", issued: todayISO() } : i),
      })),
      updateSettings: (patch) => setState((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
      markNotificationsRead: (ids) => setState((s) => ({ ...s, notificationsRead: [...new Set([...s.notificationsRead, ...ids])] })),
      resetDemo: () => { setState(seed); try { localStorage.removeItem(KEY); } catch { /* ignore */ } },
    };
  }, [state, ready]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export { customerName };
