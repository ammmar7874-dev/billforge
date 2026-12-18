import Link from "next/link";
import { seed, metrics, money0 } from "@/lib/data";
import { Reveal, CountUp } from "@/components/fx";
import { HeroInvoice, Ticker, MeterPlay, EventStream, ModelPlayground } from "@/components/landing-fx";

const IMG = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?q=80&w=${w}&auto=format&fit=crop`;

export default function Landing() {
  const m = metrics(seed);
  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <Link href="/" className="brand"><span className="brand-mark">B</span> BillForge</Link>
          <nav className="topnav" aria-label="Landing">
            <a href="#anatomy">Anatomy</a><a href="#models">Pricing models</a><a href="#meter">Usage meter</a><a href="#pricing">Pricing</a><a href="#faq">FAQ</a>
          </nav>
          <Link href="/login" className="btn btn-primary btn-sm">Open demo <span className="arr">→</span></Link>
        </div>
      </header>

      <main>
        {/* ---------- HERO ---------- */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <p className="eyebrow">Invoicing &amp; usage billing</p>
              <h1>
                Every call.<br />
                Every seat.<br />
                <span className="gold">Billed</span> <span className="outline">exactly.</span>
              </h1>
              <p className="lede">
                Flat plans, per-seat teams and metered usage in one ledger — with the
                untidy parts handled properly: part-payments, credit notes, dunning
                retries and a different tax rate for every customer on the books.
              </p>
              <div className="hero-cta">
                <Link href="/login" className="btn btn-primary">Try the live demo <span className="arr">→</span></Link>
                <a href="#meter" className="btn btn-outline">Play with the meter</a>
              </div>
              <p className="hero-note">{"// demo runs in your browser · seeded data · no card, no keys"}</p>
              <div className="hero-stats">
                <div className="hero-stat">
                  <strong><CountUp value={m.mrr} formatType="money0" /></strong>
                  <span>MRR in demo</span>
                </div>
                <div className="hero-stat">
                  <strong><CountUp value={m.arr} formatType="money0" /></strong>
                  <span>ARR run-rate</span>
                </div>
                <div className="hero-stat">
                  <strong><CountUp value={m.activeSubs} /></strong>
                  <span>Active subscriptions</span>
                </div>
              </div>
              <EventStream />
            </div>
            <HeroInvoice />
          </div>
        </section>

        <Ticker />

        {/* ---------- ANATOMY OF AN INVOICE ---------- */}
        <section className="section wrap" id="anatomy">
          <Reveal>
            <p className="kicker">01 — Anatomy of an invoice</p>
            <h2>Every number on the page <span className="gold">can show its working</span></h2>
            <p className="sub">Fjordline&apos;s December invoice, annotated the way their finance team reads it.</p>
          </Reveal>
          <div className="anatomy">
            <Reveal>
              <div className="anatomy-sheet">
                <div className="inv-head">
                  <div><span className="inv-brand">Forge Labs Inc.</span><small>Stockholm</small></div>
                  <div className="inv-no">INVOICE<strong>BF-2026-1033</strong>due 15 Dec 2026</div>
                </div>
                <ul className="inv-lines anatomy-lines">
                  <li><span>Ledger Growth — December<small>flat, renews 11 Jan</small></span><span className="amt">$84.00</span><em className="anno">①</em></li>
                  <li><span>API calls — November<small>687,412 × $0.0038, metered live</small></span><span className="amt">$2,612.17</span><em className="anno">②</em></li>
                  <li><span>Seat Ledger — 14 seats<small>14 × $11.50</small></span><span className="amt">$161.00</span><em className="anno">③</em></li>
                  <li><span>Swedish VAT 25%<small>customer rate, SE556677-889901</small></span><span className="amt">$714.29</span><em className="anno">④</em></li>
                  <li className="pay-line"><span>Part-payment 9 Dec<small>Visa •••• 8814 · PO FJ-8841</small></span><span className="amt">−$1,500.00</span><em className="anno">⑤</em></li>
                </ul>
                <div className="inv-total"><span>Balance open</span><strong>$2,071.46</strong></div>
                <span className="hand-note">Sarah: balance after board approval ✓</span>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <ol className="anatomy-notes">
                <li><strong>① Flat line</strong><p>Renews on the 11th, not the 1st — cycles follow the customer&apos;s start date, not the calendar.</p></li>
                <li><strong>② Metered line</strong><p>Quantity is exact, not rounded to thousands. 687,412 calls at $0.0038 — audit it with a calculator.</p></li>
                <li><strong>③ Seat line</strong><p>Change seats mid-cycle and proration splits the month by days, both lines shown.</p></li>
                <li><strong>④ Tax line</strong><p>The customer&apos;s own rate and tax ID print on the invoice. Edit the rate and only future invoices change.</p></li>
                <li><strong>⑤ Part-payment</strong><p>Balances net off payments and credit notes. “Part-paid” is a real status, not a footnote.</p></li>
              </ol>
            </Reveal>
          </div>
        </section>

        {/* ---------- PRICING MODEL PLAYGROUND ---------- */}
        <section className="section section-dark" id="models">
          <div className="wrap">
            <Reveal>
              <p className="kicker">02 — Pricing models, compared</p>
              <h2>Same customer. <span className="gold">Three ways to charge them.</span></h2>
              <p className="sub">Drag the team size and API volume — watch which model wins, and when it flips.</p>
            </Reveal>
            <Reveal delay={120}><ModelPlayground /></Reveal>
          </div>
        </section>

        {/* ---------- BENTO LEDGER ---------- */}
        <section className="section wrap" id="features">
          <Reveal>
            <p className="kicker">03 — The ledger</p>
            <h2>Everything between <span className="gold">“usage happened”</span> and “invoice paid”</h2>
            <p className="sub">Built for API products, AI tools and SaaS teams whose pricing does not fit a single monthly number.</p>
          </Reveal>
          <div className="bento">
            <Reveal className="bento-wide">
              <article className="bento-card" style={{ height: "100%" }}>
                <span className="tag">Metering</span>
                <h3>Usage events, priced live</h3>
                <p>API calls, AI tokens, storage, emails — recorded as events and priced against the customer&apos;s plan the moment they land. Fjordline&apos;s November: 687,412 calls, $2,612.17, priced as they landed.</p>
                <div className="mini-bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
              </article>
            </Reveal>
            <Reveal delay={90}>
              <article className="bento-card bento-photo" style={{ height: "100%" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={IMG("1611974789855-9c2a0a7236a3", 900)} alt="Market chart glowing on a trading screen" loading="lazy" />
                <div className="photo-cap">
                  <h3>MRR you can defend</h3>
                  <p>Derived from the same records as your invoices.</p>
                </div>
              </article>
            </Reveal>
            <Reveal delay={180}>
              <article className="bento-card" style={{ height: "100%" }}>
                <span className="tag">Reporting</span>
                <div className="big-num"><CountUp value={m.mrr} formatType="money0" /><small> / mo</small></div>
                <p style={{ marginTop: 10 }}>Pause a subscription in the demo and watch this number roll down in real time.</p>
              </article>
            </Reveal>
            <Reveal>
              <article className="bento-card" style={{ height: "100%" }}>
                <span className="tag">Plans</span>
                <h3>Three pricing models</h3>
                <div className="ledger-rows">
                  <div><span>Ledger Growth — flat</span><strong>$84.00</strong></div>
                  <div><span>Seat Ledger — per seat</span><strong>$11.50</strong></div>
                  <div><span>Metered API — per call</span><strong>$0.0038</strong></div>
                  <div><span>Token Meter — per token</span><strong>$0.000011</strong></div>
                </div>
              </article>
            </Reveal>
            <Reveal delay={90}>
              <article className="bento-card" style={{ height: "100%" }}>
                <span className="tag">Invoices</span>
                <h3>Real tax maths</h3>
                <p>Per-customer tax rates — Swedish VAT 25%, German 19%, Nigerian 7.5% — and balances that net off part-payments and credit notes, not just totals.</p>
              </article>
            </Reveal>
            <Reveal delay={180} className="bento-wide">
              <article className="bento-card bento-photo" style={{ height: "100%", minHeight: 240 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={IMG("1556742049-0cfed4f6a45d", 1200)} alt="Customer paying by card at a terminal" loading="lazy" />
                <div className="photo-cap">
                  <h3>Subscriptions without surprises</h3>
                  <p>Trialing, active, paused, cancelled — lifecycle states with renewal dates, seats and a monthly value that always adds up.</p>
                </div>
              </article>
            </Reveal>
          </div>
        </section>

        {/* ---------- METER PLAYGROUND ---------- */}
        <section className="section section-dark" id="meter">
          <div className="wrap meter-play">
            <Reveal>
              <p className="kicker">04 — Try the meter</p>
              <h2>Drag it. <span className="gold">Watch the price think.</span></h2>
              <p className="sub">
                This is the exact maths BillForge runs on every usage event — quantity times
                unit price, no rounding games, no end-of-month surprises. Your customers see
                the same number you do, while there is still time to act on it.
              </p>
              <Link href="/login" className="btn btn-primary">Record real events in the demo <span className="arr">→</span></Link>
            </Reveal>
            <Reveal delay={120}>
              <MeterPlay />
            </Reveal>
          </div>
        </section>

        {/* ---------- HOW ---------- */}
        <section className="section wrap" id="how">
          <Reveal>
            <p className="kicker">05 — How it works</p>
            <h2>Three steps, <span className="gold">one ledger</span></h2>
            <p className="sub">The same flow the demo walks you through, end to end.</p>
          </Reveal>
          <div className="steps">
            <Reveal>
              <article className="step">
                <div className="step-num">01</div>
                <h3>Define plans</h3>
                <p>Create a flat, per-seat or metered plan and subscribe customers to it. Mix models on one account — Growth plus API usage is the classic.</p>
              </article>
            </Reveal>
            <Reveal delay={110}>
              <article className="step">
                <div className="step-num">02</div>
                <h3>Meter usage</h3>
                <p>Your product sends events to <code>POST /usage-events</code> on the FastAPI service. Each one is priced immediately against the plan.</p>
              </article>
            </Reveal>
            <Reveal delay={220}>
              <article className="step">
                <div className="step-num">03</div>
                <h3>Invoice &amp; collect</h3>
                <p>At cycle end, subscription and usage lines roll into one invoice with tax and a due date. Mark it paid — stamp and all.</p>
              </article>
            </Reveal>
          </div>
        </section>

        {/* ---------- QUOTE ---------- */}
        <section className="section quote-band" style={{ padding: "72px 0" }}>
          <div className="wrap">
            <Reveal>
              <figure className="quote" style={{ margin: 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={IMG("1573496359142-b8d87734a5a2", 500)} alt="Finance lead portrait" loading="lazy" />
                <div>
                  <blockquote>
                    “We stopped reconciling usage in spreadsheets. The invoice our customers
                    get is the same maths we watched happen all month.”
                  </blockquote>
                  <figcaption>SARAH LINDQVIST — FINANCE, FJORDLINE METRICS AB (DEMO CUSTOMER)</figcaption>
                </div>
              </figure>
            </Reveal>
          </div>
        </section>

        {/* ---------- PRICING ---------- */}
        <section className="section wrap" id="pricing">
          <Reveal>
            <p className="kicker">06 — Pricing</p>
            <h2>Start free. <span className="gold">Scale when the ledger does.</span></h2>
            <p className="sub">Paid tiers are illustrative in this demo — nothing here charges you.</p>
          </Reveal>
          <Reveal>
            <div className="pricing-ledger">
              <table>
                <thead><tr><th>Plan</th><th className="right">Price</th><th>Invoices</th><th>Metering</th><th>Workspaces</th><th>Support</th><th /></tr></thead>
                <tbody>
                  <tr>
                    <td><strong>Ledger Solo</strong><div className="small">for the first paying customers</div></td>
                    <td className="right mono">$0<small> / mo</small></td><td>50 / month</td><td>—</td><td>1</td><td>Email</td>
                    <td><Link href="/login" className="btn btn-outline btn-sm">Start in demo</Link></td>
                  </tr>
                  <tr className="featured-row">
                    <td><strong>Ledger Growth</strong> <span className="pop-badge inline">MOST POPULAR</span><div className="small">usage metering, credit notes, dunning</div></td>
                    <td className="right mono">$84<small> / mo</small></td><td>Unlimited</td><td>API + tokens</td><td>3</td><td>Priority</td>
                    <td><Link href="/login" className="btn btn-primary btn-sm">Try in demo <span className="arr">→</span></Link></td>
                  </tr>
                  <tr>
                    <td><strong>Ledger Scale</strong><div className="small">volume tiers, approvals, SSO</div></td>
                    <td className="right mono">$249<small> / mo</small></td><td>Unlimited</td><td>Custom meters</td><td>Unlimited</td><td>Named contact</td>
                    <td><Link href="/login" className="btn btn-outline btn-sm">Explore demo</Link></td>
                  </tr>
                </tbody>
              </table>
              <p className="small mono" style={{ marginTop: 12 }}>{"// demo tiers are illustrative — the demo itself costs nothing and charges nobody"}</p>
            </div>
          </Reveal>
        </section>


        {/* ---------- FAQ ---------- */}
        <section className="section wrap" id="faq" style={{ paddingTop: 10 }}>
          <Reveal>
            <p className="kicker">07 — Asked by finance teams</p>
            <h2>Proration, VAT and <span className="gold">the awkward cases</span></h2>
          </Reveal>
          <div className="faq-list">
            {[
              ["A customer upgrades on the 19th. What exactly happens?",
               "They are credited for the unused days of the old plan and charged for the remaining days of the new one — both lines printed separately. Upgrade Ledger Solo ($27) to Ledger Growth ($84) with 12 of 30 days left: credit $10.80, charge $33.60, net $22.80 before tax. Try it on the Subscriptions page; the maths shows before you confirm."],
              ["Which tax rate applies — ours or the customer's?",
               "The customer's. Fjordline in Sweden pays 25% VAT, Spedition Keller in Germany 19%, Kano Health in Nigeria 7.5%, each with their tax ID printed on the invoice. Change a customer's rate and only future invoices follow — issued invoices keep the rate they were born with."],
              ["What if a customer pays half now, half later?",
               "Record the part-payment against the invoice. Status becomes part-paid, the balance nets down everywhere — dashboard, aging buckets, notifications — and the print view shows the payment history. Fjordline's BF-2026-1033 is sitting at $2,071.46 open right now."],
              ["We double-counted usage during an outage. Now what?",
               "Issue a credit note against the invoice with the reason attached — TiffinStack got CN-2026-0041 for $38.50 after duplicate token events on 14 November. The credit reduces the balance and stays visible on the printed invoice."],
              ["A SEPA debit bounced. Does BillForge chase it?",
               "Yes — dunning steps run on a schedule, each one logged on the invoice with its result. Spedition Keller is on retry 2 of 4; Jonas replied that payment lands after the freight run on 19 December, and that note lives on the timeline, not in someone's inbox."],
            ].map(([q, a], i) => (
              <Reveal key={q} delay={i * 70}>
                <details className="faq-item">
                  <summary>{q}<span className="faq-plus" aria-hidden="true">+</span></summary>
                  <p>{a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------- ARCHITECTURE ---------- */}
        <section className="section wrap" id="stack" style={{ paddingTop: 20 }}>
          <div className="arch">
            <Reveal>
              <p className="kicker">08 — Architecture</p>
              <h2>Built like a <span className="gold">real billing platform</span></h2>
              <p className="sub" style={{ marginBottom: 30 }}>
                Next.js frontend, a Python FastAPI billing service, and PostgreSQL — the same
                shape production billing systems use, sized to run on free tiers.
              </p>
              <div className="arch-rows">
                <div className="arch-row">
                  <strong>Next.js + TypeScript</strong>
                  <p>Dashboard, customer screens and Node API routes mirroring the billing contract.</p>
                </div>
                <div className="arch-row">
                  <strong>FastAPI (Python)</strong>
                  <p>Customers, plans, subscriptions, usage events and invoices as a documented REST API.</p>
                </div>
                <div className="arch-row">
                  <strong>PostgreSQL</strong>
                  <p>Schema and seed SQL included for Neon or Supabase free tier; demo mode needs no database at all.</p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={130}>
              <div className="arch-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={IMG("1486406146926-c627a92ad1ab", 1200)} alt="Glass office tower facade at dusk" loading="lazy" />
                <div className="photo-cap">
                  {"// example from the demo data"}<br />
                  687,412 API calls + Ledger Growth = <strong style={{ color: "var(--gold-2)" }}>$2,696.17</strong> before Swedish VAT
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="wrap">
          <p className="footer-big">BillForge</p>
          <div className="footer-inner">
            <span><strong style={{ color: "var(--paper)" }}>BillForge</strong> — a portfolio project by Muhammad Ammar Amjad.</span>
            <span>Demo data is fictional. No real payments are processed.</span>
            <Link href="/login">Open the demo →</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
