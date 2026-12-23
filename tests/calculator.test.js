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
