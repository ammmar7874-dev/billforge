-- BillForge demo seed (fictional data, December 2026). Run after db/schema.sql.
insert into customers (id, name, company, email, country, status, since) values
  ('cus_01','Sarah Lindqvist','Nordwind Analytics','billing@nordwind.io','Sweden','active','2026-02-11'),
  ('cus_02','Marcus Webb','Webb & Co. Legal','accounts@webbco.com','United Kingdom','active','2026-03-02'),
  ('cus_03','Priya Nair','CloudKitchen Labs','finance@cloudkitchen.app','India','active','2026-01-19'),
  ('cus_04','Diego Fernández','Taller Digital','hola@tallerdigital.es','Spain','active','2026-04-08'),
  ('cus_05','Emma Chen','Brightpath Education','ops@brightpath.edu','Canada','trial','2026-11-28'),
  ('cus_06','Jonas Keller','Keller Logistics','buchhaltung@keller-log.de','Germany','active','2025-12-15'),
  ('cus_07','Aisha Bello','Sahara Health','billing@saharahealth.ng','Nigeria','active','2026-05-21'),
  ('cus_08','Tom Alvarez','Alvarez Fitness Group','tom@alvarezfitness.com','United States','churned','2026-06-30')
on conflict (id) do nothing;

insert into plans (id, name, model, price, unit, features) values
  ('plan_starter','Starter','flat',29,'workspace','{"50 invoices / month","1 workspace","Email support"}'),
  ('plan_growth','Growth','flat',79,'workspace','{"Unlimited invoices","Usage metering","3 workspaces","Priority support"}'),
  ('plan_team','Team Seats','seat',12,'seat','{"Per-seat billing","Roles & approvals","Audit log"}'),
  ('plan_api','API Usage','usage',0.004,'API call','{"Metered API calls","Real-time usage events","Volume tiers"}'),
  ('plan_ai','AI Tokens','usage',0.000012,'token','{"Token metering","Per-model pricing","Spend alerts"}')
on conflict (id) do nothing;

insert into subscriptions (id, customer_id, plan_id, status, seats, started, renews) values
  ('sub_01','cus_01','plan_growth','active',1,'2026-02-11','2027-01-11'),
  ('sub_02','cus_01','plan_api','active',1,'2026-02-11','2027-01-11'),
  ('sub_03','cus_02','plan_team','active',14,'2026-03-02','2027-01-02'),
  ('sub_04','cus_03','plan_growth','active',1,'2026-01-19','2026-12-19'),
  ('sub_05','cus_03','plan_ai','active',1,'2026-03-15','2026-12-15'),
  ('sub_06','cus_04','plan_starter','active',1,'2026-04-08','2027-01-08'),
  ('sub_07','cus_05','plan_growth','trialing',1,'2026-11-28','2026-12-28'),
  ('sub_08','cus_06','plan_team','active',32,'2025-12-15','2026-12-15'),
  ('sub_09','cus_07','plan_starter','paused',1,'2026-05-21','2027-01-21'),
  ('sub_10','cus_08','plan_starter','cancelled',1,'2026-06-30','2026-11-30')
on conflict (id) do nothing;

insert into usage_events (id, customer_id, meter, quantity, event_date) values
  ('use_01','cus_01','api_calls',412000,'2026-07-31'),
  ('use_02','cus_01','api_calls',468000,'2026-08-31'),
  ('use_03','cus_01','api_calls',521000,'2026-09-30'),
  ('use_04','cus_01','api_calls',604000,'2026-10-31'),
  ('use_05','cus_01','api_calls',688000,'2026-11-30'),
  ('use_06','cus_01','api_calls',342000,'2026-12-12'),
  ('use_07','cus_03','ai_tokens',18400000,'2026-09-30'),
  ('use_08','cus_03','ai_tokens',23900000,'2026-10-31'),
  ('use_09','cus_03','ai_tokens',31200000,'2026-11-30'),
  ('use_10','cus_03','ai_tokens',15800000,'2026-12-12'),
  ('use_11','cus_06','storage_gb',4200,'2026-11-30'),
  ('use_12','cus_06','storage_gb',4650,'2026-12-12'),
  ('use_13','cus_04','emails',18400,'2026-11-30'),
  ('use_14','cus_04','emails',9200,'2026-12-10')
on conflict (id) do nothing;

insert into invoices (id, number, customer_id, issued, due, status, tax_rate) values
  ('inv_01','BF-2026-1041','cus_01','2026-12-01','2026-12-15','open',0.25),
  ('inv_02','BF-2026-1040','cus_03','2026-12-01','2026-12-15','open',0.18),
  ('inv_03','BF-2026-1039','cus_06','2026-11-15','2026-11-29','overdue',0.19),
  ('inv_04','BF-2026-1038','cus_02','2026-12-02','2026-12-16','paid',0.20),
  ('inv_05','BF-2026-1037','cus_04','2026-12-08','2026-12-22','paid',0.21),
  ('inv_06','BF-2026-1036','cus_01','2026-11-01','2026-11-15','paid',0.25),
  ('inv_07','BF-2026-1035','cus_07','2026-11-21','2026-12-05','overdue',0.075),
  ('inv_08','BF-2026-1042','cus_05','2026-12-12','2026-12-26','draft',0.13)
on conflict (id) do nothing;

insert into invoice_lines (invoice_id, description, quantity, unit_price) values
  ('inv_01','Growth plan — December 2026',1,79),
  ('inv_01','API calls — November usage',688000,0.004),
  ('inv_02','Growth plan — December 2026',1,79),
  ('inv_02','AI tokens — November usage',31200000,0.000012),
  ('inv_03','Team Seats — 32 seats, Nov–Dec',32,12),
  ('inv_03','Storage — November',4200,0.023),
  ('inv_04','Team Seats — 14 seats, December',14,12),
  ('inv_05','Starter plan — December 2026',1,29),
  ('inv_05','Emails sent — November',18400,0.0012),
  ('inv_06','Growth plan — November 2026',1,79),
  ('inv_06','API calls — October usage',604000,0.004),
  ('inv_07','Starter plan — Nov–Dec 2026',1,29),
  ('inv_08','Growth plan — trial conversion',1,79);
