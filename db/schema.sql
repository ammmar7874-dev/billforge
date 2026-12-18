-- BillForge PostgreSQL schema.
-- Works on Neon / Supabase free tiers. Run this, then db/seed.sql.
-- Money is stored as numeric(14,6) so per-token / per-call unit prices keep precision.

create extension if not exists pgcrypto;

create table if not exists customers (
  id          text primary key default ('cus_' || substr(md5(random()::text), 1, 8)),
  name        text not null,
  company     text not null,
  email       text not null unique,
  country     text not null,
  status      text not null default 'active' check (status in ('active','trial','churned')),
  since       date not null default current_date,
  created_at  timestamptz not null default now()
);

create table if not exists plans (
  id          text primary key default ('plan_' || substr(md5(random()::text), 1, 8)),
  name        text not null,
  model       text not null check (model in ('flat','seat','usage')),
  price       numeric(14,6) not null check (price >= 0),
  unit        text not null default 'workspace',
  interval    text not null default 'month',
  features    text[] not null default '{}',
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists subscriptions (
  id          text primary key default ('sub_' || substr(md5(random()::text), 1, 8)),
  customer_id text not null references customers(id) on delete cascade,
  plan_id     text not null references plans(id),
  status      text not null default 'active' check (status in ('active','trialing','paused','cancelled')),
  seats       int not null default 1 check (seats >= 1),
  started     date not null default current_date,
  renews      date not null,
  created_at  timestamptz not null default now()
);
create index if not exists subscriptions_customer_idx on subscriptions(customer_id);
create index if not exists subscriptions_status_idx on subscriptions(status);

create table if not exists usage_events (
  id          text primary key default ('use_' || substr(md5(random()::text), 1, 8)),
  customer_id text not null references customers(id) on delete cascade,
  meter       text not null check (meter in ('api_calls','ai_tokens','storage_gb','emails')),
  quantity    numeric(18,3) not null check (quantity > 0),
  event_date  date not null default current_date,
  created_at  timestamptz not null default now()
);
create index if not exists usage_customer_meter_date_idx on usage_events(customer_id, meter, event_date);

create table if not exists invoices (
  id          text primary key default ('inv_' || substr(md5(random()::text), 1, 8)),
  number      text not null unique,
  customer_id text not null references customers(id) on delete cascade,
  issued      date not null default current_date,
  due         date not null,
  status      text not null default 'open' check (status in ('paid','open','overdue','draft')),
  tax_rate    numeric(5,4) not null default 0.20 check (tax_rate >= 0 and tax_rate <= 0.40),
  created_at  timestamptz not null default now()
);
create index if not exists invoices_customer_idx on invoices(customer_id);
create index if not exists invoices_status_idx on invoices(status);

create table if not exists invoice_lines (
  id          bigint generated always as identity primary key,
  invoice_id  text not null references invoices(id) on delete cascade,
  description text not null,
  quantity    numeric(18,3) not null check (quantity > 0),
  unit_price  numeric(14,6) not null check (unit_price >= 0)
);
create index if not exists invoice_lines_invoice_idx on invoice_lines(invoice_id);

-- Handy reporting view: invoice totals with tax.
create or replace view invoice_totals as
select i.id, i.number, i.customer_id, i.status, i.issued, i.due,
       coalesce(sum(l.quantity * l.unit_price), 0) as subtotal,
       coalesce(sum(l.quantity * l.unit_price), 0) * i.tax_rate as tax,
       coalesce(sum(l.quantity * l.unit_price), 0) * (1 + i.tax_rate) as total
from invoices i
left join invoice_lines l on l.invoice_id = i.id
group by i.id;
