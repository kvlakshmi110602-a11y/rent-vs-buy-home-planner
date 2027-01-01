export interface RentVsBuyPlan {
  homePrice: number;
  downPaymentPct: number;
  mortgageRatePct: number;
  mortgageTermYears: number;
  closingCostPct: number;
  propertyTaxPct: number;
  homeownersInsuranceAnnual: number;
  maintenancePct: number;
  hoaMonthly: number;
  homeAppreciationPct: number;
  sellingCostPct: number;
  monthlyRent: number;
  rentGrowthPct: number;
  renterInsuranceMonthly: number;
  investmentReturnPct: number;
  horizonYears: number;
}

export interface RentVsBuyAnalysis {
  verdict: "buy" | "rent";
  buyerAdvantage: number;
  buyerNetWorth: number;
  renterNetWorth: number;
  breakEvenYear: number | null;
  priceToRentRatio: number | null;
  monthlyPayment: number;
  upfrontCash: number;
  warnings: string[];
}
