"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Field } from "@/components/ui";
import { toast } from "@/components/fx";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("demo@billforge.app");
  const [password, setPassword] = useState("billforge-demo");

  function submit(e: FormEvent) {
    e.preventDefault();
    localStorage.setItem("billforge-auth", "demo");
    toast("Welcome back — December ledger loaded");
    router.push("/app");
  }
  return (
    <main className="auth">
      <div className="auth-visual">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1449824913935-59a10b8d2000?q=80&w=1400&auto=format&fit=crop"
          alt="City lights at night, offices still billing"
        />
        <div className="cap">
          <h2>While the city sleeps,<br />the meter <span className="gold">keeps counting.</span></h2>
          <p>{"// 687,412 API calls priced last month · $0.0038 each · zero spreadsheets"}</p>
        </div>
      </div>
      <div className="auth-side">
        <form className="auth-card" onSubmit={submit}>
          <Link href="/" className="brand"><span className="brand-mark">B</span> BillForge</Link>
          <h1>Sign in to the demo</h1>
          <p className="sub">Forge Labs Inc. workspace, seeded with December 2026 billing data.</p>
          <div className="demo-box">
            Demo account — email <code>demo@billforge.app</code>, password <code>billforge-demo</code>. Already filled in below.
          </div>
          <Field label="Email"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
          <Field label="Password"><input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
          <button className="btn btn-primary" style={{ width: "100%" }} type="submit">
            Open dashboard <span className="arr">→</span>
          </button>
          <p className="sub" style={{ marginTop: 18, fontSize: ".92rem" }}>
            Demo mode: changes are saved in your browser only.{" "}
            <Link href="/" style={{ color: "var(--gold-ink)", fontWeight: 700 }}>Back to home</Link>
          </p>
        </form>
      </div>
    </main>
  );
}
