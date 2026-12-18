"""
BillForge billing API (FastAPI).

Original implementation written for this portfolio project. The architecture
(customers -> plans -> subscriptions -> usage events -> invoices) follows the
general shape of modern billing platforms such as Polar
(https://github.com/polarsource/polar, Apache-2.0); no Polar code is used.

Demo mode: seeded in-memory store, no database or API keys required.
Production mode: point DATABASE_URL at a free Neon/Supabase PostgreSQL
instance and swap the store functions for SQLAlchemy/psycopg queries using
db/schema.sql in the repository root. The HTTP contract stays identical,
and the Next.js app mirrors these endpoints under /api/* so the free
frontend deploy works even when this service is asleep.
"""

from __future__ import annotations

import os
import uuid
from datetime import date, timedelta
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="BillForge Billing API",
    description="Customers, plans, subscriptions, usage metering and invoicing.",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

METERS = {
    "api_calls": {"label": "API calls", "price_per_unit": 0.004, "unit": "calls"},
    "ai_tokens": {"label": "AI tokens", "price_per_unit": 0.000012, "unit": "tokens"},
    "storage_gb": {"label": "Storage", "price_per_unit": 0.023, "unit": "GB"},
    "emails": {"label": "Emails sent", "price_per_unit": 0.0012, "unit": "emails"},
}

# ---------------------------------------------------------------------------
# Seeded demo store (mirrors lib/data.ts in the Next.js app)
# ---------------------------------------------------------------------------
STORE: dict[str, list[dict]] = {
    "customers": [
        {"id": "cus_01", "name": "Sarah Lindqvist", "company": "Nordwind Analytics", "email": "billing@nordwind.io", "country": "Sweden", "status": "active", "since": "2026-02-11"},
        {"id": "cus_02", "name": "Marcus Webb", "company": "Webb & Co. Legal", "email": "accounts@webbco.com", "country": "United Kingdom", "status": "active", "since": "2026-03-02"},
        {"id": "cus_03", "name": "Priya Nair", "company": "CloudKitchen Labs", "email": "finance@cloudkitchen.app", "country": "India", "status": "active", "since": "2026-01-19"},
        {"id": "cus_06", "name": "Jonas Keller", "company": "Keller Logistics", "email": "buchhaltung@keller-log.de", "country": "Germany", "status": "active", "since": "2025-12-15"},
    ],
    "plans": [
        {"id": "plan_starter", "name": "Starter", "model": "flat", "price": 29, "unit": "workspace", "interval": "month", "active": True},
        {"id": "plan_growth", "name": "Growth", "model": "flat", "price": 79, "unit": "workspace", "interval": "month", "active": True},
        {"id": "plan_team", "name": "Team Seats", "model": "seat", "price": 12, "unit": "seat", "interval": "month", "active": True},
        {"id": "plan_api", "name": "API Usage", "model": "usage", "price": 0.004, "unit": "API call", "interval": "month", "active": True},
        {"id": "plan_ai", "name": "AI Tokens", "model": "usage", "price": 0.000012, "unit": "token", "interval": "month", "active": True},
    ],
    "subscriptions": [
        {"id": "sub_01", "customer_id": "cus_01", "plan_id": "plan_growth", "status": "active", "seats": 1, "started": "2026-02-11", "renews": "2027-01-11"},
        {"id": "sub_02", "customer_id": "cus_01", "plan_id": "plan_api", "status": "active", "seats": 1, "started": "2026-02-11", "renews": "2027-01-11"},
        {"id": "sub_03", "customer_id": "cus_02", "plan_id": "plan_team", "status": "active", "seats": 14, "started": "2026-03-02", "renews": "2027-01-02"},
        {"id": "sub_08", "customer_id": "cus_06", "plan_id": "plan_team", "status": "active", "seats": 32, "started": "2025-12-15", "renews": "2026-12-15"},
    ],
    "usage_events": [
        {"id": "use_05", "customer_id": "cus_01", "meter": "api_calls", "quantity": 688000, "date": "2026-11-30"},
        {"id": "use_06", "customer_id": "cus_01", "meter": "api_calls", "quantity": 342000, "date": "2026-12-12"},
        {"id": "use_09", "customer_id": "cus_03", "meter": "ai_tokens", "quantity": 31200000, "date": "2026-11-30"},
    ],
    "invoices": [
        {"id": "inv_01", "number": "BF-2026-1041", "customer_id": "cus_01", "issued": "2026-12-01", "due": "2026-12-15", "status": "open", "tax_rate": 0.25,
         "lines": [{"description": "Growth plan - December 2026", "quantity": 1, "unit_price": 79},
                   {"description": "API calls - November usage", "quantity": 688000, "unit_price": 0.004}]},
        {"id": "inv_04", "number": "BF-2026-1038", "customer_id": "cus_02", "issued": "2026-12-02", "due": "2026-12-16", "status": "paid", "tax_rate": 0.20,
         "lines": [{"description": "Team Seats - 14 seats, December", "quantity": 14, "unit_price": 12}]},
    ],
}


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}"


def find(collection: str, item_id: str) -> dict:
    for item in STORE[collection]:
        if item["id"] == item_id:
            return item
    raise HTTPException(status_code=404, detail=f"{collection[:-1]} {item_id} not found")


def invoice_totals(invoice: dict) -> dict:
    subtotal = sum(line["quantity"] * line["unit_price"] for line in invoice["lines"])
    tax = subtotal * invoice["tax_rate"]
    return {"subtotal": round(subtotal, 2), "tax": round(tax, 2), "total": round(subtotal + tax, 2)}


def subscription_monthly_value(sub: dict) -> float:
    if sub["status"] in ("paused", "cancelled"):
        return 0.0
    plan = find("plans", sub["plan_id"])
    if plan["model"] == "flat":
        return float(plan["price"])
    if plan["model"] == "seat":
        return float(plan["price"]) * sub["seats"]
    meter = "ai_tokens" if plan["id"] == "plan_ai" else "api_calls"
    events = [e for e in STORE["usage_events"] if e["customer_id"] == sub["customer_id"] and e["meter"] == meter]
    if not events:
        return 0.0
    latest = max(e["date"][:7] for e in events)
    qty = sum(e["quantity"] for e in events if e["date"].startswith(latest))
    return round(qty * plan["price"] * (2.4 if latest == "2026-12" else 1), 2)


# ---------------------------------------------------------------------------
# Request models
# ---------------------------------------------------------------------------
class CustomerIn(BaseModel):
    name: str
    company: str
    email: str
    country: str


class PlanIn(BaseModel):
    name: str
    model: Literal["flat", "seat", "usage"]
    price: float = Field(ge=0)
    unit: str = "workspace"
    interval: str = "month"


class SubscriptionIn(BaseModel):
    customer_id: str
    plan_id: str
    seats: int = Field(default=1, ge=1)


class UsageEventIn(BaseModel):
    customer_id: str
    meter: Literal["api_calls", "ai_tokens", "storage_gb", "emails"]
    quantity: float = Field(gt=0)


class InvoiceFromSubscriptionIn(BaseModel):
    subscription_id: str
    tax_rate: float = Field(default=0.20, ge=0, le=0.40)


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "billforge-api", "mode": "demo" if not os.getenv("DATABASE_URL") else "postgres", "version": "1.0.0"}


@app.get("/customers")
def list_customers() -> dict:
    return {"data": STORE["customers"]}


@app.post("/customers", status_code=201)
def create_customer(body: CustomerIn) -> dict:
    customer = {"id": new_id("cus"), "status": "active", "since": date.today().isoformat(), **body.model_dump()}
    STORE["customers"].insert(0, customer)
    return {"data": customer}


@app.get("/plans")
def list_plans() -> dict:
    return {"data": STORE["plans"]}


@app.post("/plans", status_code=201)
def create_plan(body: PlanIn) -> dict:
    plan = {"id": new_id("plan"), "active": True, **body.model_dump()}
    STORE["plans"].insert(0, plan)
    return {"data": plan}


@app.get("/subscriptions")
def list_subscriptions() -> dict:
    return {"data": [{**s, "monthly_value": subscription_monthly_value(s)} for s in STORE["subscriptions"]]}


@app.post("/subscriptions", status_code=201)
def create_subscription(body: SubscriptionIn) -> dict:
    find("customers", body.customer_id)
    find("plans", body.plan_id)
    today = date.today()
    sub = {"id": new_id("sub"), "status": "active", "started": today.isoformat(),
           "renews": (today + timedelta(days=30)).isoformat(), **body.model_dump()}
    STORE["subscriptions"].insert(0, sub)
    return {"data": {**sub, "monthly_value": subscription_monthly_value(sub)}}


@app.patch("/subscriptions/{subscription_id}")
def update_subscription(subscription_id: str, status: Literal["active", "paused", "cancelled"]) -> dict:
    sub = find("subscriptions", subscription_id)
    sub["status"] = status
    return {"data": {**sub, "monthly_value": subscription_monthly_value(sub)}}


@app.get("/usage-events")
def list_usage_events(customer_id: Optional[str] = None) -> dict:
    events = STORE["usage_events"]
    if customer_id:
        events = [e for e in events if e["customer_id"] == customer_id]
    return {"data": [{**e, "priced_at": round(e["quantity"] * METERS[e["meter"]]["price_per_unit"], 2)} for e in events]}


@app.post("/usage-events", status_code=201)
def record_usage_event(body: UsageEventIn) -> dict:
    find("customers", body.customer_id)
    event = {"id": new_id("use"), "date": date.today().isoformat(), **body.model_dump()}
    STORE["usage_events"].insert(0, event)
    priced = round(body.quantity * METERS[body.meter]["price_per_unit"], 2)
    return {"data": {**event, "priced_at": priced, "currency": "USD"}}


@app.get("/invoices")
def list_invoices(status: Optional[str] = None) -> dict:
    invoices = STORE["invoices"]
    if status:
        invoices = [i for i in invoices if i["status"] == status]
    return {"data": [{**i, **invoice_totals(i)} for i in invoices]}


@app.post("/invoices/from-subscription", status_code=201)
def create_invoice(body: InvoiceFromSubscriptionIn) -> dict:
    sub = find("subscriptions", body.subscription_id)
    plan = find("plans", sub["plan_id"])
    amount = subscription_monthly_value(sub)
    if plan["model"] == "seat":
        lines = [{"description": f"{plan['name']} - {sub['seats']} seats", "quantity": sub["seats"], "unit_price": plan["price"]}]
    elif plan["model"] == "usage":
        lines = [{"description": f"{plan['name']} - metered usage", "quantity": 1, "unit_price": amount}]
    else:
        lines = [{"description": f"{plan['name']} - monthly", "quantity": 1, "unit_price": plan["price"]}]
    today = date.today()
    invoice = {
        "id": new_id("inv"),
        "number": f"BF-{today.year}-{1043 + len(STORE['invoices'])}",
        "customer_id": sub["customer_id"],
        "issued": today.isoformat(),
        "due": (today + timedelta(days=14)).isoformat(),
        "status": "open",
        "tax_rate": body.tax_rate,
        "lines": lines,
    }
    STORE["invoices"].insert(0, invoice)
    return {"data": {**invoice, **invoice_totals(invoice)}}


@app.post("/invoices/{invoice_id}/pay")
def pay_invoice(invoice_id: str) -> dict:
    invoice = find("invoices", invoice_id)
    invoice["status"] = "paid"
    return {"data": {**invoice, **invoice_totals(invoice)}}


@app.get("/metrics")
def metrics() -> dict:
    mrr = sum(subscription_monthly_value(s) for s in STORE["subscriptions"])
    outstanding = sum(invoice_totals(i)["total"] for i in STORE["invoices"] if i["status"] in ("open", "overdue"))
    return {"data": {"mrr": round(mrr, 2), "arr": round(mrr * 12, 2), "outstanding": round(outstanding, 2),
                     "active_subscriptions": sum(1 for s in STORE["subscriptions"] if s["status"] == "active")}}
