/* Run with: npm test */
import test from "node:test";
import assert from "node:assert/strict";
import { calculatePayment, calculateSalary } from "../src/lib/calculator.js";
import { TAX_CONFIG } from "../src/config/tax.config.js";

const config = TAX_CONFIG;
const year = config.years["2026-27"];
const category = (id) => year.paymentCategories.find((c) => c.id === id);

test("salary ₹12.75 lakh, new regime: rebate makes tax nil", () => {
  const r = calculateSalary(year, { grossSalary: 1275000, regime: "new" });
  assert.equal(r.taxableIncome, 1200000);
  assert.equal(r.totalTax, 0);
});

test("salary ₹18 lakh, new regime", () => {
  const r = calculateSalary(year, { grossSalary: 1800000, regime: "new" });
  // Taxable 17.25L: 20k + 40k + 60k + 25k = 1.45L, +4% cess = 1,50,800
  assert.equal(r.taxableIncome, 1725000);
  assert.equal(r.totalTax, 150800);
  assert.equal(Math.round(r.monthlyTds), 12567);
});

test("marginal relief just above ₹12 lakh taxable", () => {
  const r = calculateSalary(year, { grossSalary: 1285000, regime: "new" });
  // Taxable 12.10L: slab tax 61,500 capped at ₹10,000 excess, +4% cess
  assert.equal(r.marginalReliefApplied, true);
  assert.equal(r.totalTax, 10400);
});

test("old regime with deductions", () => {
  const r = calculateSalary(year, {
    grossSalary: 1000000,
    deductions: 150000,
    regime: "old",
    ageGroup: "below60",
  });
  // Taxable 8L: 12,500 + 60,000 = 72,500, +4% cess = 75,400
  assert.equal(r.taxableIncome, 800000);
  assert.equal(r.totalTax, 75400);
});

test("professional fees ₹1,00,000 at 10%", () => {
  const r = calculatePayment(year, category("professional-fees"), {
    amount: 100000,
    hasPan: true,
  });
  assert.equal(r.applies, true);
  assert.equal(r.tds, 10000);
  assert.equal(r.netPayable, 90000);
});

test("professional fees below threshold: no TDS", () => {
  const r = calculatePayment(year, category("professional-fees"), {
    amount: 40000,
    hasPan: true,
  });
  assert.equal(r.applies, false);
  assert.equal(r.tds, 0);
});

test("contractor: 1% individual, 2% company", () => {
  const individual = calculatePayment(year, category("contractor"), {
    amount: 200000,
    payeeType: "individual",
    hasPan: true,
  });
  const company = calculatePayment(year, category("contractor"), {
    amount: 200000,
    payeeType: "other",
    hasPan: true,
  });
  assert.equal(individual.tds, 2000);
  assert.equal(company.tds, 4000);
});

test("no PAN lifts the rate to 20%", () => {
  const r = calculatePayment(year, category("commission"), {
    amount: 100000,
    hasPan: false,
  });
  assert.equal(r.rate, 20);
  assert.equal(r.tds, 20000);
});

test("goods purchase: TDS only on the excess over ₹50 lakh", () => {
  const r = calculatePayment(year, category("goods-purchase"), {
    amount: 6000000,
    hasPan: true,
  });
  assert.equal(r.taxableBase, 1000000);
  assert.equal(r.tds, 1000);
});

test("bank interest: senior citizen threshold", () => {
  const senior = calculatePayment(year, category("bank-interest"), {
    amount: 80000,
    isSeniorCitizen: true,
    hasPan: true,
  });
  const regular = calculatePayment(year, category("bank-interest"), {
    amount: 80000,
    isSeniorCitizen: false,
    hasPan: true,
  });
  assert.equal(senior.applies, false);
  assert.equal(regular.tds, 8000);
});

import { num } from "../src/lib/calculator.js";

test("num: parses grouped digits, rejects negatives and junk", () => {
  assert.equal(num("18,00,000"), 1800000);
  assert.equal(num("-5000"), 0);
  assert.equal(num("1.2.3"), 0);
  assert.equal(num(""), 0);
  assert.equal(num(null), 0);
  assert.equal(num(250000), 250000);
});

test("threshold boundary: exactly at threshold means no TDS (above-only)", () => {
  const r = calculatePayment(year, category("professional-fees"), {
    amount: 50000,
    hasPan: true,
  });
  assert.equal(r.applies, false);
  const over = calculatePayment(year, category("professional-fees"), {
    amount: 50001,
    hasPan: true,
  });
  assert.equal(over.applies, true);
});

test("property purchase: threshold is inclusive (>= 50 lakh)", () => {
  const at = calculatePayment(year, category("property-purchase"), {
    amount: 5000000,
    hasPan: true,
  });
  assert.equal(at.applies, true);
  assert.equal(at.tds, 50000);
  const below = calculatePayment(year, category("property-purchase"), {
    amount: 4999999,
    hasPan: true,
  });
  assert.equal(below.applies, false);
});

test("director fees: no threshold, TDS from first rupee; nil payment no TDS", () => {
  const r = calculatePayment(year, category("director-fees"), { amount: 1000, hasPan: true });
  assert.equal(r.applies, true);
  assert.equal(r.tds, 100);
  const nil = calculatePayment(year, category("director-fees"), { amount: 0, hasPan: true });
  assert.equal(nil.applies, false);
  assert.equal(nil.tds, 0);
});

test("contractor aggregate threshold crossed by cumulative payments", () => {
  const r = calculatePayment(year, category("contractor"), {
    amount: 20000,
    alreadyPaidThisYear: 90000,
    payeeType: "individual",
    hasPan: true,
  });
  assert.equal(r.applies, true);
  assert.equal(r.crossedThisPayment, true);
});

test("rent: monthly threshold, already-paid ignored", () => {
  const r = calculatePayment(year, category("rent-building"), {
    amount: 50000,
    alreadyPaidThisYear: 600000,
    hasPan: true,
  });
  assert.equal(r.applies, false);
});

test("goods purchase excess base across payments", () => {
  const r = calculatePayment(year, category("goods-purchase"), {
    amount: 2000000,
    alreadyPaidThisYear: 4500000,
    hasPan: true,
  });
  // Cumulative 65L, excess over 50L is 15L; none taxed before.
  assert.equal(r.taxableBase, 1500000);
  assert.equal(r.tds, 1500);
});

test("no PAN does not lower a rate already above 20%", () => {
  const cat = { ...category("professional-fees"), rate: 30 };
  const r = calculatePayment(year, cat, { amount: 100000, hasPan: false });
  assert.equal(r.rate, 30);
});

test("salary: zero and tiny incomes pay no tax; rounding to nearest 10", () => {
  assert.equal(calculateSalary(year, { grossSalary: 0, regime: "new" }).totalTax, 0);
  const r = calculateSalary(year, { grossSalary: 1300000, regime: "new" });
  assert.equal(r.totalTax % 10, 0);
});

test("salary: already deducted and months remaining spread the balance", () => {
  const r = calculateSalary(year, {
    grossSalary: 1800000,
    regime: "new",
    tdsAlreadyDeducted: 50800,
    monthsRemaining: 4,
  });
  assert.equal(r.balanceTax, 100000);
  assert.equal(r.monthlyTds, 25000);
});

test("old regime senior and super-senior slabs", () => {
  const senior = calculateSalary(year, {
    grossSalary: 600000,
    regime: "old",
    ageGroup: "senior",
  });
  // Taxable 5.5L: 5% of 2L = 10,000 + 20% of 50k = 10,000; rebate cap
  // does not apply above 5L; +4% cess = 20,800.
  assert.equal(senior.totalTax, 20800);
  const superSenior = calculateSalary(year, {
    grossSalary: 550000,
    regime: "old",
    ageGroup: "superSenior",
  });
  assert.equal(superSenior.taxableIncome, 500000);
  assert.equal(superSenior.totalTax, 0);
});

test("surcharge applies above 50 lakh taxable (new regime capped table)", () => {
  const r = calculateSalary(year, { grossSalary: 6000000, regime: "new" });
  assert.equal(r.surchargeRate, 10);
  assert.ok(r.surcharge > 0);
});

test("FY 2025-26 categories use legacy section references", () => {
  const old = config.years["2025-26"].paymentCategories.find((c) => c.id === "contractor");
  assert.equal(old.reference, "Sec. 194C");
  const r = calculatePayment(config.years["2025-26"], old, {
    amount: 200000,
    payeeType: "other",
    hasPan: true,
  });
  assert.equal(r.tds, 4000);
});
