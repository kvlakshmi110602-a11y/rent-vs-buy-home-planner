import React from "react";
import { RentVsBuyPlanner } from "./components/RentVsBuyPlanner";
import type { RentVsBuyPlan } from "./types";

const defaultPlan: RentVsBuyPlan = {
  homePrice: 450000, downPaymentPct: 20, mortgageRatePct: 6.5,
  mortgageTermYears: 30, closingCostPct: 2, propertyTaxPct: 1.1,
  homeownersInsuranceAnnual: 1800, maintenancePct: 1, hoaMonthly: 0,
  homeAppreciationPct: 3, sellingCostPct: 6, monthlyRent: 2200,
  rentGrowthPct: 3, renterInsuranceMonthly: 25, investmentReturnPct: 6,
  horizonYears: 7,
};

export default function App() {
  return (
    <main>
      <h1>Venkata Lakshmi Kothapalli — Full Stack Developer</h1>
      <RentVsBuyPlanner initial={defaultPlan} />
    </main>
  );
}
