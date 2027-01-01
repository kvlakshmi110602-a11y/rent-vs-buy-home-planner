"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULT_PLAN, normalize, monthlyPayment, simulate, breakEvenYear,
  analyze, sensitivity, createStore } = require("../lib/rentVsBuy");

test("defaults: $450k home, 20% down, $2,200 rent, 7-year horizon", () => {
  const a = analyze();
  assert.equal(a.downPayment, 90000);
  assert.equal(a.closingCosts, 9000);
  assert.equal(a.upfrontCash, 99000);
  assert.equal(a.loanAmount, 360000);
  assert.equal(a.plan.horizonYears, 7);
});

test("monthly payment matches amortization formula", () => {
  assert.equal(monthlyPayment(360000, 6.5, 30), 2275.44);
  assert.equal(monthlyPayment(120000, 0, 10), 1000); // zero-rate branch
  assert.equal(monthlyPayment(0, 6.5, 30), 0);
});

test("first month splits principal vs interest and adds carrying costs", () => {
  const a = analyze();
  assert.equal(a.firstMonth.interest, 1950); // 360000 * 6.5% / 12
  assert.equal(a.firstMonth.principal, 325.44);
  assert.equal(a.firstMonth.tax, 412.5);
  assert.equal(a.firstMonth.buyerMonthly, 3212.94);
  assert.equal(a.firstMonth.renterMonthly, 2225);
});

test("default verdict: renting wins at 7 years by about $41,457", () => {
  const a = analyze();
  assert.equal(a.verdict, "rent");
  assert.equal(a.buyerAdvantage, -41456.67);
  assert.equal(a.buyerNetWorth, 194737.65);
  assert.equal(a.renterNetWorth, 236194.32);
});

test("sale proceeds = appreciated value - 6% selling costs - remaining loan", () => {
  const a = analyze();
  assert.equal(a.homeValue, 553443.24); // 450000 * 1.03^7
  assert.equal(a.remainingLoan, 325499);
  assert.ok(Math.abs(a.saleProceeds
    - (a.homeValue - a.sellingCosts - a.remainingLoan)) < 0.02);
});

test("renter portfolio starts from buyer's upfront cash and monthly gap", () => {
  const s0 = simulate(normalize({}), 0);
  assert.equal(s0.renterPortfolio, 99000); // down + closing invested
  assert.equal(s0.buyerPortfolio, 0);
  const a = analyze();
  assert.ok(a.renterPortfolio > 99000); // grew + monthly difference invested
  assert.equal(a.buyerPortfolio, 0); // buyer spent more every month
});

test("break-even year is 24 at defaults; buying leads by year 30", () => {
  const plan = normalize({});
  assert.equal(breakEvenYear(plan), 24);
  assert.ok(simulate(plan, 23).buyerAdvantage < 0);
  assert.ok(simulate(plan, 30).buyerAdvantage > 0);
});

test("loan fully amortizes: zero balance and principal sums to loan at term", () => {
  const s = simulate(normalize({}), 30);
  assert.equal(s.remainingLoan, 0);
  assert.ok(Math.abs(s.totalPrincipalPaid - 360000) < 1);
});

test("higher appreciation or higher rent flips the verdict to buy", () => {
  assert.equal(analyze({ homeAppreciationPct: 5 }).verdict, "buy");
  assert.equal(analyze({ monthlyRent: 2640 }).verdict, "buy");
  assert.equal(analyze({ homeAppreciationPct: 0 }).verdict, "rent");
});

test("price-to-rent ratio and unrecoverable-cost check", () => {
  const a = analyze();
  assert.equal(a.priceToRentRatio, 17.05); // 450000 / (2200*12)
  assert.equal(a.unrecoverableCostPctYear1, 7.3); // 6.5*0.8 + 1.1 + 1
  assert.equal(a.unrecoverableMonthlyYear1, 2737.5);
});

test("warnings fire for low down payment, short horizon, high price-to-rent", () => {
  const a = analyze({ downPaymentPct: 5, horizonYears: 2, monthlyRent: 1500 });
  assert.ok(a.warnings.some((w) => w.includes("PMI")));
  assert.ok(a.warnings.some((w) => w.includes("Short horizon")));
  assert.ok(a.warnings.some((w) => w.includes("Price-to-rent")));
  assert.equal(analyze().warnings.length, 0);
});

test("normalize clamps out-of-range input and falls back on junk", () => {
  const p = normalize({ homePrice: -5, horizonYears: 999, monthlyRent: "abc" });
  assert.equal(p.homePrice, 0);
  assert.equal(p.horizonYears, 40);
  assert.equal(p.monthlyRent, DEFAULT_PLAN.monthlyRent);
});

test("sensitivity is monotonic in appreciation, rate and rent", () => {
  const s = sensitivity();
  const adv = (rows) => rows.map((r) => r.buyerAdvantage);
  assert.deepEqual(adv(s.byAppreciation),
    [...adv(s.byAppreciation)].sort((x, y) => x - y));
  assert.deepEqual(adv(s.byMortgageRate),
    [...adv(s.byMortgageRate)].sort((x, y) => y - x));
  assert.deepEqual(adv(s.byRent), [...adv(s.byRent)].sort((x, y) => x - y));
  assert.equal(s.byHorizon.length, 5);
});

test("scenario store adds, lists and deletes in memory", () => {
  const store = createStore();
  const item = store.add("Stay 15 years", { horizonYears: 15 });
  assert.equal(item.id, 1);
  assert.equal(store.list().length, 1);
  assert.equal(item.analysis.plan.horizonYears, 15);
  assert.equal(store.remove(1), true);
  assert.equal(store.remove(1), false);
});
