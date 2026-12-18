export type PricingModel = "flat" | "usage" | "seat";
export type SubStatus = "active" | "trialing" | "paused" | "cancelled";
export type InvoiceStatus = "paid" | "open" | "overdue" | "draft" | "partial";

export interface Customer {
  id: string; name: string; company: string; email: string; country: string; flag: string;
  status: "active" | "trial" | "churned"; since: string;
  taxRate: number; taxId: string; paymentMethod: string; termsDays: number; dunning: string;
}
export interface Plan { id: string; name: string; model: PricingModel; price: number; unit: string; interval: string; features: string[]; active: boolean; }
export interface Subscription { id: string; customerId: string; planId: string; status: SubStatus; seats: number; started: string; renews: string; }
export interface UsageEvent { id: string; customerId: string; meter: string; quantity: number; date: string; source?: string; }
export interface InvoiceLine { description: string; quantity: number; unitPrice: number; }
export interface Payment { id: string; amount: number; date: string; method: string; note: string; }
export interface CreditNote { id: string; number: string; amount: number; reason: string; date: string; }
export interface DunningStep { id: string; date: string; action: string; result: string; }
export interface Invoice {
  id: string; number: string; customerId: string; issued: string; due: string;
  status: InvoiceStatus; lines: InvoiceLine[]; taxRate: number;
  payments: Payment[]; creditNotes: CreditNote[]; dunning: DunningStep[]; memo?: string;
}
export interface Settings {
  companyName: string; companyCity: string; currency: string;
  invoicePrefix: string; paymentTermsDays: number; taxLabel: string; footerNote: string;
}
export interface BillForgeState {
  customers: Customer[]; plans: Plan[]; subscriptions: Subscription[];
  usage: UsageEvent[]; invoices: Invoice[]; settings: Settings; notificationsRead: string[];
}

export const METERS: Record<string, { label: string; pricePerUnit: number; unit: string }> = {
  api_calls: { label: "API calls", pricePerUnit: 0.0038, unit: "calls" },
  ai_tokens: { label: "AI tokens", pricePerUnit: 0.000011, unit: "tokens" },
  storage_gb: { label: "Storage", pricePerUnit: 0.021, unit: "GB" },
  emails: { label: "Emails sent", pricePerUnit: 0.0011, unit: "emails" },
};

export const seed: BillForgeState = {
  settings: {
    companyName: "Forge Labs Inc.", companyCity: "Stockholm", currency: "USD",
    invoicePrefix: "BF", paymentTermsDays: 14, taxLabel: "VAT / GST",
    footerNote: "Payable by card or bank transfer. Quote the invoice number as reference.",
  },
  notificationsRead: [],
  customers: [
    { id: "cus_01", name: "Sarah Lindqvist", company: "Fjordline Metrics AB", email: "ekonomi@fjordline.se", country: "Sweden", flag: "🇸🇪 SE", status: "active", since: "2026-02-11", taxRate: 0.25, taxId: "SE556677-889901", paymentMethod: "Visa •••• 8814", termsDays: 14, dunning: "—" },
    { id: "cus_02", name: "Marcus Webb", company: "Hartwell & Grey LLP", email: "accounts@hartwellgrey.co.uk", country: "United Kingdom", flag: "🇬🇧 GB", status: "active", since: "2026-03-02", taxRate: 0.2, taxId: "GB 842 1190 47", paymentMethod: "Amex •••• 1005", termsDays: 30, dunning: "—" },
    { id: "cus_03", name: "Priya Nair", company: "TiffinStack Technologies", email: "finance@tiffinstack.in", country: "India", flag: "🇮🇳 IN", status: "active", since: "2026-01-19", taxRate: 0.18, taxId: "29AAKCT4821F1Z5", paymentMethod: "UPI · tiffinstack@okhdfc", termsDays: 14, dunning: "—" },
    { id: "cus_04", name: "Lucía Ferrer", company: "Estudio Bruma", email: "hola@estudiobruma.es", country: "Spain", flag: "🇪🇸 ES", status: "active", since: "2026-04-08", taxRate: 0.21, taxId: "B87654321", paymentMethod: "Mastercard •••• 5521", termsDays: 14, dunning: "—" },
    { id: "cus_05", name: "Emma Chen", company: "Northfield Learning Co-op", email: "ops@northfieldlearning.ca", country: "Canada", flag: "🇨🇦 CA", status: "trial", since: "2026-11-28", taxRate: 0.13, taxId: "ON 7314 8820 RT0001", paymentMethod: "Visa •••• 3092 (trial)", termsDays: 14, dunning: "trial ends 28 Dec" },
    { id: "cus_06", name: "Jonas Keller", company: "Spedition Keller GmbH", email: "buchhaltung@spedition-keller.de", country: "Germany", flag: "🇩🇪 DE", status: "active", since: "2025-12-15", taxRate: 0.19, taxId: "DE 318 442 907", paymentMethod: "SEPA · DE89 •••• 4471", termsDays: 14, dunning: "retry 2 of 4 · 19 Dec" },
    { id: "cus_07", name: "Aisha Bello", company: "Kano Health Systems", email: "billing@kanohealth.ng", country: "Nigeria", flag: "🇳🇬 NG", status: "active", since: "2026-05-21", taxRate: 0.075, taxId: "TIN 20441187-0001", paymentMethod: "Visa •••• 7740", termsDays: 21, dunning: "reminder sent 12 Dec" },
    { id: "cus_08", name: "Tom Alvarez", company: "IronPeak Fitness Group", email: "tom@ironpeak.fit", country: "United States", flag: "🇺🇸 US", status: "churned", since: "2026-06-30", taxRate: 0, taxId: "—", paymentMethod: "Visa •••• 4242 (expired)", termsDays: 14, dunning: "written off 30 Nov" },
    { id: "cus_09", name: "Wouter Janssens", company: "Brugge Freight BV", email: "facturen@bruggefreight.be", country: "Belgium", flag: "🇧🇪 BE", status: "active", since: "2026-09-03", taxRate: 0.21, taxId: "BE 0741.882.310", paymentMethod: "SEPA · BE68 •••• 9918", termsDays: 30, dunning: "—" },
  ],
  plans: [
    { id: "plan_starter", name: "Ledger Solo", model: "flat", price: 27, unit: "workspace", interval: "month", features: ["50 invoices / month", "1 workspace", "Email support"], active: true },
    { id: "plan_growth", name: "Ledger Growth", model: "flat", price: 84, unit: "workspace", interval: "month", features: ["Unlimited invoices", "Usage metering", "3 workspaces", "Priority support"], active: true },
    { id: "plan_team", name: "Seat Ledger", model: "seat", price: 11.5, unit: "seat", interval: "month", features: ["Per-seat billing", "Roles & approvals", "Audit log"], active: true },
    { id: "plan_api", name: "Metered API", model: "usage", price: 0.0038, unit: "API call", interval: "month", features: ["Metered API calls", "Real-time usage events", "Volume tiers"], active: true },
    { id: "plan_ai", name: "Token Meter", model: "usage", price: 0.000011, unit: "token", interval: "month", features: ["Token metering", "Per-model pricing", "Spend alerts"], active: true },
  ],
  subscriptions: [
    { id: "sub_01", customerId: "cus_01", planId: "plan_growth", status: "active", seats: 1, started: "2026-02-11", renews: "2027-01-11" },
    { id: "sub_02", customerId: "cus_01", planId: "plan_api", status: "active", seats: 1, started: "2026-02-11", renews: "2027-01-11" },
    { id: "sub_03", customerId: "cus_02", planId: "plan_team", status: "active", seats: 14, started: "2026-03-02", renews: "2027-01-02" },
    { id: "sub_04", customerId: "cus_03", planId: "plan_growth", status: "active", seats: 1, started: "2026-01-19", renews: "2026-12-19" },
    { id: "sub_05", customerId: "cus_03", planId: "plan_ai", status: "active", seats: 1, started: "2026-03-15", renews: "2026-12-15" },
    { id: "sub_06", customerId: "cus_04", planId: "plan_starter", status: "active", seats: 1, started: "2026-04-08", renews: "2027-01-08" },
    { id: "sub_07", customerId: "cus_05", planId: "plan_growth", status: "trialing", seats: 1, started: "2026-11-28", renews: "2026-12-28" },
    { id: "sub_08", customerId: "cus_06", planId: "plan_team", status: "active", seats: 32, started: "2025-12-15", renews: "2026-12-15" },
    { id: "sub_09", customerId: "cus_07", planId: "plan_starter", status: "paused", seats: 1, started: "2026-05-21", renews: "2027-01-21" },
    { id: "sub_10", customerId: "cus_08", planId: "plan_starter", status: "cancelled", seats: 1, started: "2026-06-30", renews: "2026-11-30" },
    { id: "sub_11", customerId: "cus_09", planId: "plan_team", status: "active", seats: 9, started: "2026-09-03", renews: "2027-01-03" },
  ],
  usage: [
    { id: "use_01", customerId: "cus_01", meter: "api_calls", quantity: 411882, date: "2026-07-31", source: "api" },
    { id: "use_02", customerId: "cus_01", meter: "api_calls", quantity: 467309, date: "2026-08-31", source: "api" },
    { id: "use_03", customerId: "cus_01", meter: "api_calls", quantity: 520774, date: "2026-09-30", source: "api" },
    { id: "use_04", customerId: "cus_01", meter: "api_calls", quantity: 603118, date: "2026-10-31", source: "api" },
    { id: "use_05", customerId: "cus_01", meter: "api_calls", quantity: 687412, date: "2026-11-30", source: "api" },
    { id: "use_06", customerId: "cus_01", meter: "api_calls", quantity: 341905, date: "2026-12-12", source: "api" },
    { id: "use_07", customerId: "cus_03", meter: "ai_tokens", quantity: 18412553, date: "2026-09-30", source: "api" },
    { id: "use_08", customerId: "cus_03", meter: "ai_tokens", quantity: 23908114, date: "2026-10-31", source: "api" },
    { id: "use_09", customerId: "cus_03", meter: "ai_tokens", quantity: 31204887, date: "2026-11-30", source: "api" },
    { id: "use_10", customerId: "cus_03", meter: "ai_tokens", quantity: 15733201, date: "2026-12-12", source: "api" },
    { id: "use_11", customerId: "cus_06", meter: "storage_gb", quantity: 4187, date: "2026-11-30", source: "nightly job" },
    { id: "use_12", customerId: "cus_06", meter: "storage_gb", quantity: 4642, date: "2026-12-12", source: "nightly job" },
    { id: "use_13", customerId: "cus_04", meter: "emails", quantity: 18377, date: "2026-11-30", source: "api" },
    { id: "use_14", customerId: "cus_04", meter: "emails", quantity: 9214, date: "2026-12-10", source: "api" },
    { id: "use_15", customerId: "cus_09", meter: "emails", quantity: 6408, date: "2026-12-09", source: "csv import" },
  ],
  invoices: [
    { id: "inv_01", number: "BF-2026-1033", customerId: "cus_01", issued: "2026-12-01", due: "2026-12-15", status: "partial", taxRate: 0.25, memo: "PO FJ-8841 quoted on remittance", payments: [{ id: "pay_01", amount: 1500, date: "2026-12-09", method: "Visa •••• 8814", note: "part-payment, balance after board approval" }], creditNotes: [], dunning: [],
      lines: [{ description: "Ledger Growth — December 2026", quantity: 1, unitPrice: 84 }, { description: "API calls — November usage", quantity: 687412, unitPrice: 0.0038 }] },
    { id: "inv_02", number: "BF-2026-1026", customerId: "cus_03", issued: "2026-12-01", due: "2026-12-15", status: "open", taxRate: 0.18, payments: [], creditNotes: [{ id: "cn_01", number: "CN-2026-0041", amount: 38.5, reason: "Duplicate token events, 14 Nov outage window", date: "2026-12-04" }], dunning: [],
      lines: [{ description: "Ledger Growth — December 2026", quantity: 1, unitPrice: 84 }, { description: "AI tokens — November usage", quantity: 31204887, unitPrice: 0.000011 }] },
    { id: "inv_03", number: "BF-2026-1019", customerId: "cus_06", issued: "2026-11-15", due: "2026-11-29", status: "overdue", taxRate: 0.19, payments: [], creditNotes: [],
      dunning: [
        { id: "dun_01", date: "2026-11-30", action: "Friendly reminder emailed to buchhaltung@", result: "opened, no reply" },
        { id: "dun_02", date: "2026-12-05", action: "SEPA debit retry 1 of 4", result: "returned — insufficient funds" },
        { id: "dun_03", date: "2026-12-12", action: "Second reminder + statement PDF", result: "Jonas replied: pays after freight run, ~19 Dec" },
      ],
      lines: [{ description: "Seat Ledger — 32 seats, Nov–Dec", quantity: 32, unitPrice: 11.5 }, { description: "Storage — November", quantity: 4187, unitPrice: 0.021 }] },
    { id: "inv_04", number: "BF-2026-1007", customerId: "cus_02", issued: "2026-12-02", due: "2027-01-01", status: "paid", taxRate: 0.2, payments: [{ id: "pay_02", amount: 193.2, date: "2026-12-06", method: "Amex •••• 1005", note: "paid 26 days early, as usual" }], creditNotes: [], dunning: [],
      lines: [{ description: "Seat Ledger — 14 seats, December", quantity: 14, unitPrice: 11.5 }] },
    { id: "inv_05", number: "BF-2026-0994", customerId: "cus_04", issued: "2026-12-08", due: "2026-12-22", status: "paid", taxRate: 0.21, payments: [{ id: "pay_03", amount: 57.12, date: "2026-12-11", method: "Mastercard •••• 5521", note: "" }], creditNotes: [], dunning: [],
      lines: [{ description: "Ledger Solo — December 2026", quantity: 1, unitPrice: 27 }, { description: "Emails sent — November", quantity: 18377, unitPrice: 0.0011 }] },
    { id: "inv_06", number: "BF-2026-0981", customerId: "cus_01", issued: "2026-11-01", due: "2026-11-15", status: "paid", taxRate: 0.25, payments: [{ id: "pay_04", amount: 2969.81, date: "2026-11-13", method: "Visa •••• 8814", note: "" }], creditNotes: [], dunning: [],
      lines: [{ description: "Ledger Growth — November 2026", quantity: 1, unitPrice: 84 }, { description: "API calls — October usage", quantity: 603118, unitPrice: 0.0038 }] },
    { id: "inv_07", number: "BF-2026-0973", customerId: "cus_07", issued: "2026-11-21", due: "2026-12-12", status: "overdue", taxRate: 0.075, payments: [], creditNotes: [],
      dunning: [{ id: "dun_04", date: "2026-12-13", action: "Reminder to billing@kanohealth.ng", result: "Aisha: grant tranche lands 22 Dec" }],
      lines: [{ description: "Ledger Solo — Nov–Dec 2026", quantity: 1, unitPrice: 27 }] },
    { id: "inv_08", number: "BF-2026-1040", customerId: "cus_05", issued: "2026-12-12", due: "2026-12-28", status: "draft", taxRate: 0.13, memo: "Send only if trial converts — Emma decides 27 Dec", payments: [], creditNotes: [], dunning: [],
      lines: [{ description: "Ledger Growth — trial conversion, January", quantity: 1, unitPrice: 84 }] },
    { id: "inv_09", number: "BF-2026-1038", customerId: "cus_09", issued: "2026-12-03", due: "2027-01-02", status: "open", taxRate: 0.21, payments: [], creditNotes: [], dunning: [],
      lines: [{ description: "Seat Ledger — 9 seats, December", quantity: 9, unitPrice: 11.5 }, { description: "Emails sent — early December", quantity: 6408, unitPrice: 0.0011 }] },
  ],
};

export const money = (n: number, currency = "USD") =>
  n.toLocaleString("en-US", { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = (n: number, currency = "USD") =>
  n.toLocaleString("en-US", { style: "currency", currency, maximumFractionDigits: 0 });
export const num = (n: number) => n.toLocaleString("en-US");
export const fmtDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const invoiceSubtotal = (inv: Invoice) => inv.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0);
export const invoiceTax = (inv: Invoice) => invoiceSubtotal(inv) * inv.taxRate;
export const invoiceTotal = (inv: Invoice) => invoiceSubtotal(inv) + invoiceTax(inv);
export const invoicePaid = (inv: Invoice) => (inv.payments ?? []).reduce((s, p) => s + p.amount, 0);
export const invoiceCredited = (inv: Invoice) => (inv.creditNotes ?? []).reduce((s, c) => s + c.amount, 0);
export const invoiceBalance = (inv: Invoice) => Math.max(0, Math.round((invoiceTotal(inv) - invoicePaid(inv) - invoiceCredited(inv)) * 100) / 100);

export function displayStatus(inv: Invoice): InvoiceStatus {
  if (inv.status === "draft") return "draft";
  if (invoiceBalance(inv) <= 0.005) return "paid";
  if (invoicePaid(inv) > 0 || invoiceCredited(inv) > 0) return "partial";
  return inv.status === "paid" ? "open" : inv.status;
}

export function subscriptionMonthly(state: BillForgeState, sub: Subscription): number {
  const plan = state.plans.find((p) => p.id === sub.planId);
  if (!plan || sub.status === "cancelled" || sub.status === "paused") return 0;
  if (plan.model === "flat") return plan.price;
  if (plan.model === "seat") return plan.price * sub.seats;
  const meterKey = plan.id === "plan_ai" ? "ai_tokens" : "api_calls";
  const events = state.usage.filter((u) => u.customerId === sub.customerId && u.meter === meterKey);
  if (!events.length) return 0;
  const latest = events.map((e) => e.date.slice(0, 7)).sort().at(-1);
  const qty = events.filter((e) => e.date.startsWith(latest!)).reduce((s, e) => s + e.quantity, 0);
  const factor = latest === "2026-12" ? 2.4 : 1;
  return qty * plan.price * factor;
}

export function metrics(state: BillForgeState) {
  const mrr = state.subscriptions.reduce((s, sub) => s + subscriptionMonthly(state, sub), 0);
  const live = state.invoices.filter((i) => displayStatus(i) !== "draft");
  const outstanding = live.reduce((s, i) => s + invoiceBalance(i), 0);
  const overdue = live.filter((i) => i.status === "overdue").reduce((s, i) => s + invoiceBalance(i), 0);
  const paidDec = state.invoices.flatMap((i) => i.payments ?? []).filter((p) => p.date.startsWith("2026-12")).reduce((s, p) => s + p.amount, 0);
  const activeSubs = state.subscriptions.filter((s) => s.status === "active").length;
  return { mrr, arr: mrr * 12, outstanding, overdue, paidDec, activeSubs, customers: state.customers.filter((c) => c.status === "active").length };
}

export function usageRevenueByMonth(state: BillForgeState) {
  const months = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
  return months.map((m) => ({
    month: new Date(m + "-01T00:00:00").toLocaleDateString("en-GB", { month: "short" }),
    value: state.usage.filter((u) => u.date.startsWith(m)).reduce((s, u) => s + u.quantity * (METERS[u.meter]?.pricePerUnit ?? 0), 0),
  }));
}

export function cashflowByMonth(state: BillForgeState) {
  const months = ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];
  return months.map((m) => ({
    key: m,
    month: new Date(m + "-01T00:00:00").toLocaleDateString("en-GB", { month: "short" }),
    invoiced: state.invoices.filter((i) => i.issued.startsWith(m) && i.status !== "draft").reduce((s, i) => s + invoiceTotal(i), 0),
    collected: state.invoices.flatMap((i) => i.payments ?? []).filter((p) => p.date.startsWith(m)).reduce((s, p) => s + p.amount, 0),
  }));
}

export const customerName = (state: BillForgeState, id: string) => state.customers.find((c) => c.id === id)?.company ?? "—";
export const planName = (state: BillForgeState, id: string) => state.plans.find((p) => p.id === id)?.name ?? "—";
export const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
export const todayISO = () => new Date().toISOString().slice(0, 10);

export function nextInvoiceNumber(state: BillForgeState) {
  const year = new Date().getFullYear();
  const nums = state.invoices.map((i) => Number(i.number.split("-").at(-1))).filter((n) => !Number.isNaN(n));
  const next = (nums.length ? Math.max(...nums) : 1000) + 1;
  return `${state.settings.invoicePrefix}-${year}-${next}`;
}
