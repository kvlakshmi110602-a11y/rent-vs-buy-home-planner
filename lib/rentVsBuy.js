"use strict";
/**
 * Rent vs Buy Home Decision Planner — shared calculation engine.
 * Sample data only: illustrative home, rent, tax and return assumptions,
 * not a mortgage offer, tax advice, or financial advice. Money is integer cents.
 *
 * Fair comparison method (equal cash flow): the renter invests the buyer's
 * upfront cash (down payment + closing costs). Each month both portfolios
 * grow, then whichever side spent less that month invests the difference.
 * At the horizon the buyer sells (selling costs deducted, loan repaid) and
 * net worths are compared, so neither side wins just by spending more.
 */
const cents = (dollars) => Math.round((Number(dollars) || 0) * 100);
const dollars = (c) => Math.round(c) / 100;
const round2 = (n) => Math.round(n * 100) / 100;

const DEFAULT_PLAN = {
  homePrice: 450000,
  downPaymentPct: 20,
  mortgageRatePct: 6.5,
  mortgageTermYears: 30,
  closingCostPct: 2, // % of price, paid upfront by buyer
  propertyTaxPct: 1.1, // % of home value per year
  homeownersInsuranceAnnual: 1800,
  maintenancePct: 1, // % of home value per year
  hoaMonthly: 0,
  homeAppreciationPct: 3,
  sellingCostPct: 6, // % of sale price
  monthlyRent: 2200,
  rentGrowthPct: 3,
  renterInsuranceMonthly: 25,
  investmentReturnPct: 6,
  horizonYears: 7,
};

function normalize(input = {}) {
  const p = { ...DEFAULT_PLAN, ...input };
  const num = (v, min, max, dflt) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : dflt;
  };
  return {
    homePrice: num(p.homePrice, 0, 1e8, DEFAULT_PLAN.homePrice),
    downPaymentPct: num(p.downPaymentPct, 0, 100, DEFAULT_PLAN.downPaymentPct),
    mortgageRatePct: num(p.mortgageRatePct, 0, 25, DEFAULT_PLAN.mortgageRatePct),
    mortgageTermYears: Math.round(num(p.mortgageTermYears, 1, 40, DEFAULT_PLAN.mortgageTermYears)),
    closingCostPct: num(p.closingCostPct, 0, 15, DEFAULT_PLAN.closingCostPct),
    propertyTaxPct: num(p.propertyTaxPct, 0, 10, DEFAULT_PLAN.propertyTaxPct),
    homeownersInsuranceAnnual: num(p.homeownersInsuranceAnnual, 0, 1e6, DEFAULT_PLAN.homeownersInsuranceAnnual),
    maintenancePct: num(p.maintenancePct, 0, 10, DEFAULT_PLAN.maintenancePct),
    hoaMonthly: num(p.hoaMonthly, 0, 1e5, DEFAULT_PLAN.hoaMonthly),
    homeAppreciationPct: num(p.homeAppreciationPct, -10, 20, DEFAULT_PLAN.homeAppreciationPct),
    sellingCostPct: num(p.sellingCostPct, 0, 20, DEFAULT_PLAN.sellingCostPct),
    monthlyRent: num(p.monthlyRent, 0, 1e6, DEFAULT_PLAN.monthlyRent),
    rentGrowthPct: num(p.rentGrowthPct, -5, 20, DEFAULT_PLAN.rentGrowthPct),
    renterInsuranceMonthly: num(p.renterInsuranceMonthly, 0, 1e5, DEFAULT_PLAN.renterInsuranceMonthly),
    investmentReturnPct: num(p.investmentReturnPct, -10, 20, DEFAULT_PLAN.investmentReturnPct),
    horizonYears: Math.round(num(p.horizonYears, 0, 40, DEFAULT_PLAN.horizonYears)),
  };
}

/** Fixed monthly principal-and-interest payment; exact-zero final balance. */
function monthlyPayment(loanDollars, annualRatePct, termYears) {
  const n = termYears * 12;
  if (loanDollars <= 0 || n <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  if (r === 0) return dollars(cents(loanDollars / n));
  return dollars(cents((loanDollars * r) / (1 - Math.pow(1 + r, -n))));
}

/**
 * Month-by-month simulation to `years`. Returns end state plus totals.
 * Home value, tax and maintenance bases appreciate monthly; rent grows
 * monthly at the annual rent-growth rate; insurance/HOA stay flat (sample).
 */
function simulate(plan, years) {
  const down = plan.homePrice * plan.downPaymentPct / 100;
  const closing = plan.homePrice * plan.closingCostPct / 100;
  const upfront = down + closing;
  let loan = plan.homePrice - down;
  const payment = monthlyPayment(loan, plan.mortgageRatePct, plan.mortgageTermYears);
  const monthlyRate = plan.mortgageRatePct / 100 / 12;
  const investMonthly = Math.pow(1 + plan.investmentReturnPct / 100, 1 / 12) - 1;
  const apprMonthly = Math.pow(1 + plan.homeAppreciationPct / 100, 1 / 12) - 1;
  const rentMonthly = Math.pow(1 + plan.rentGrowthPct / 100, 1 / 12) - 1;

  let homeValue = plan.homePrice;
  let rent = plan.monthlyRent;
  let buyerPortfolio = 0;
  let renterPortfolio = upfront; // renter invests the buyer's upfront cash
  let totalInterest = 0, totalPrincipal = 0, totalRentPaid = 0, totalBuyerCosts = 0;
  let firstMonth = null;

  const months = Math.round(years * 12);
  for (let m = 1; m <= months; m++) {
    const interest = loan * monthlyRate;
    let principal = Math.min(loan, Math.max(0, payment - interest));
    if (m === plan.mortgageTermYears * 12) principal = loan; // exact payoff
    loan -= principal;
    totalInterest += interest;
    totalPrincipal += principal;

    const tax = homeValue * plan.propertyTaxPct / 100 / 12;
    const maintenance = homeValue * plan.maintenancePct / 100 / 12;
    const insurance = plan.homeownersInsuranceAnnual / 12;
    const buyerMonthly = (principal + interest) + tax + maintenance + insurance + plan.hoaMonthly;
    const renterMonthly = rent + plan.renterInsuranceMonthly;
    if (!firstMonth) {
      firstMonth = { principal, interest, tax, maintenance, insurance,
        hoa: plan.hoaMonthly, buyerMonthly, rent, renterMonthly };
    }
    totalRentPaid += rent;
    totalBuyerCosts += buyerMonthly;

    // Portfolios grow, then the side that spent less invests the difference.
    buyerPortfolio *= 1 + investMonthly;
    renterPortfolio *= 1 + investMonthly;
    const diff = buyerMonthly - renterMonthly;
    if (diff > 0) renterPortfolio += diff; else buyerPortfolio += -diff;

    homeValue *= 1 + apprMonthly;
    rent *= 1 + rentMonthly;
  }

  const sellingCosts = homeValue * plan.sellingCostPct / 100;
  const saleProceeds = homeValue - sellingCosts - loan;
  const buyerNetWorth = saleProceeds + buyerPortfolio;
  const renterNetWorth = renterPortfolio;
  return {
    years,
    downPayment: dollars(cents(down)),
    closingCosts: dollars(cents(closing)),
    upfrontCash: dollars(cents(upfront)),
    loanAmount: dollars(cents(plan.homePrice - down)),
    monthlyPayment: payment,
    firstMonth: firstMonth ? Object.fromEntries(
      Object.entries(firstMonth).map(([k, v]) => [k, dollars(cents(v))])) : null,
    homeValue: dollars(cents(homeValue)),
    remainingLoan: dollars(cents(loan)),
    sellingCosts: dollars(cents(sellingCosts)),
    saleProceeds: dollars(cents(saleProceeds)),
    equityBeforeSaleCosts: dollars(cents(homeValue - loan)),
    buyerPortfolio: dollars(cents(buyerPortfolio)),
    renterPortfolio: dollars(cents(renterPortfolio)),
    buyerNetWorth: dollars(cents(buyerNetWorth)),
    renterNetWorth: dollars(cents(renterNetWorth)),
    buyerAdvantage: dollars(cents(buyerNetWorth - renterNetWorth)),
    totalInterest: dollars(cents(totalInterest)),
    totalPrincipalPaid: dollars(cents(totalPrincipal)),
    totalRentPaid: dollars(cents(totalRentPaid)),
    totalBuyerMonthlyCosts: dollars(cents(totalBuyerCosts)),
  };
}

/** First whole year (1–30) buying pulls ahead, or null if it never does. */
function breakEvenYear(plan) {
  for (let y = 1; y <= 30; y++) {
    if (simulate(plan, y).buyerAdvantage >= 0) return y;
  }
  return null;
}

function analyze(input = {}) {
  const plan = normalize(input);
  const result = simulate(plan, plan.horizonYears);
  const priceToRent = plan.monthlyRent > 0
    ? round2(plan.homePrice / (plan.monthlyRent * 12)) : null;
  // "5% rule" style unrecoverable-cost check for year 1 (sample rates):
  // interest + property tax + maintenance, as % of price vs annual rent.
  const unrecoverablePct = round2(
    (plan.mortgageRatePct * (1 - plan.downPaymentPct / 100))
    + plan.propertyTaxPct + plan.maintenancePct);
  const yearly = [1, 3, 5, 7, 10, 15, 20, 30].map((y) => {
    const s = simulate(plan, y);
    return { years: y, buyerNetWorth: s.buyerNetWorth,
      renterNetWorth: s.renterNetWorth, buyerAdvantage: s.buyerAdvantage };
  });
  const warnings = [];
  if (plan.downPaymentPct < 20)
    warnings.push("Down payment under 20% in this sample: real loans often add mortgage insurance (PMI), which this model does not charge — buying would look worse with it.");
  if (plan.horizonYears < 3)
    warnings.push("Short horizon: closing plus selling costs are spread over few years, which usually favors renting.");
  if (priceToRent !== null && priceToRent > 20)
    warnings.push(`Price-to-rent ratio is ${priceToRent} (price ÷ annual rent) — above 20, renting often wins unless appreciation is strong.`);
  if (result.firstMonth && result.firstMonth.buyerMonthly > result.firstMonth.renterMonthly * 1.5)
    warnings.push("First-month buyer cost is over 1.5× the rent in this sample; the renter invests that gap every month in the model.");
  if (plan.homeAppreciationPct <= 0)
    warnings.push("No home appreciation assumed: equity then comes only from principal payments, minus transaction costs.");
  return {
    plan,
    ...result,
    verdict: result.buyerAdvantage >= 0 ? "buy" : "rent",
    breakEvenYear: breakEvenYear(plan),
    priceToRentRatio: priceToRent,
    unrecoverableCostPctYear1: unrecoverablePct,
    unrecoverableMonthlyYear1: dollars(cents(plan.homePrice * unrecoverablePct / 100 / 12)),
    yearly,
    warnings,
    disclaimer: "Sample data only — illustrative home, rent, tax and return assumptions, not a mortgage offer, tax advice, or financial advice.",
  };
}

function sensitivity(input = {}) {
  const plan = normalize(input);
  const adv = (p) => simulate(p, p.horizonYears).buyerAdvantage;
  return {
    byAppreciation: [0, 2, 3, 5].map((rate) => ({
      homeAppreciationPct: rate,
      buyerAdvantage: adv({ ...plan, homeAppreciationPct: rate }),
    })),
    byMortgageRate: [-1, 0, 1].map((delta) => {
      const rate = round2(Math.max(0, plan.mortgageRatePct + delta));
      return { mortgageRatePct: rate,
        buyerAdvantage: adv({ ...plan, mortgageRatePct: rate }) };
    }),
    byRent: [0.8, 1, 1.2].map((factor) => {
      const rent = dollars(cents(plan.monthlyRent * factor));
      return { monthlyRent: rent,
        buyerAdvantage: adv({ ...plan, monthlyRent: rent }) };
    }),
    byHorizon: [3, 5, 7, 10, 15].map((years) => ({
      horizonYears: years,
      buyerAdvantage: simulate(plan, years).buyerAdvantage,
    })),
  };
}

function createStore() {
  let nextId = 1;
  const items = new Map();
  return {
    list: () => [...items.values()],
    add(name, plan) {
      const item = { id: nextId++, name: String(name || "Scenario").slice(0, 80),
        analysis: analyze(plan || {}) };
      items.set(item.id, item);
      return item;
    },
    remove: (id) => items.delete(Number(id)),
  };
}

module.exports = { DEFAULT_PLAN, normalize, monthlyPayment, simulate,
  breakEvenYear, analyze, sensitivity, createStore };
