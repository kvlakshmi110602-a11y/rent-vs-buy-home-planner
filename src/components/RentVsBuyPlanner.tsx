import React, { useState } from "react";
import type { RentVsBuyAnalysis, RentVsBuyPlan } from "../types";

const money = (n: number) =>
  (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US");

/**
 * React/TypeScript UI (source only — not wired to a build tool).
 * Mirrors the demo page in public/index.html and calls the same REST API.
 */
export function RentVsBuyPlanner({ initial }: { initial: RentVsBuyPlan }) {
  const [plan, setPlan] = useState<RentVsBuyPlan>(initial);
  const [result, setResult] = useState<RentVsBuyAnalysis | null>(null);

  const field = (label: string, key: keyof RentVsBuyPlan) => (
    <label>
      {label}
      <input
        type="number"
        value={plan[key]}
        onChange={(e) => setPlan({ ...plan, [key]: Number(e.target.value) })}
      />
    </label>
  );

  async function analyze() {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(plan),
    });
    const data = await res.json();
    setResult(data.analysis as RentVsBuyAnalysis);
  }

  return (
    <section aria-label="Rent vs Buy Home Decision Planner">
      <p>Sample data only — illustrative assumptions, not financial advice.</p>
      {field("Home price ($)", "homePrice")}
      {field("Monthly rent ($)", "monthlyRent")}
      {field("Mortgage rate (%)", "mortgageRatePct")}
      {field("Home appreciation (%/yr)", "homeAppreciationPct")}
      {field("Years until you move / sell", "horizonYears")}
      <button type="button" onClick={analyze}>
        Compare rent vs buy
      </button>
      <div aria-live="polite">
        {result && (
          <p>
            Verdict: {result.verdict === "buy" ? "Buying" : "Renting"} wins by{" "}
            {money(Math.abs(result.buyerAdvantage))} · break-even year{" "}
            {result.breakEvenYear ?? "never in 30 years"} · price-to-rent{" "}
            {result.priceToRentRatio}
          </p>
        )}
      </div>
    </section>
  );
}
