/*
 * ============================================================
 *  SINGLE SOURCE OF TRUTH — edit tax rules ONLY in this file
 * ============================================================
 * When a Budget / Finance Act changes slabs, rates or thresholds:
 *   1. Copy the latest year block under `years`, rename the key
 *      (e.g. "2027-28"), and update `defaultYear`.
 *   2. Change the numbers in that new block.
 *   3. Update `lastUpdated` and `sourceNote`.
 * No other file contains a tax rate, slab or threshold.
 *
 * Rates are percentages (10 means 10%). Amounts are in rupees.
 * Slab `upTo: null` means "and above".
 */

const PAYMENT_CATEGORIES_2026_27 = [
  {
    id: "professional-fees",
    label: "Professional fees",
    group: "Fees & services",
    reference: "Sec. 393(1) Sl. 6(iii)",
    legacyReference: "194J",
    rate: 10,
    threshold: 50000,
    thresholdPeriod: "year",
    base: "full",
    note: "Legal, medical, engineering, accountancy, consultancy and similar professional services.",
  },
  {
    id: "technical-services",
    label: "Technical services / call centre",
    group: "Fees & services",
    reference: "Sec. 393(1) Sl. 6(iii)",
    legacyReference: "194J",
    rate: 2,
    threshold: 50000,
    thresholdPeriod: "year",
    base: "full",
    note: "Fees for technical services, call-centre payments and royalty for cinematographic films.",
  },
  {
    id: "director-fees",
    label: "Director's remuneration (not salary)",
    group: "Fees & services",
    reference: "Sec. 393(1) Sl. 6(iii)",
    legacyReference: "194J",
    rate: 10,
    threshold: 0,
    thresholdPeriod: "year",
    base: "full",
    note: "No threshold — TDS applies from the first rupee.",
  },
  {
    id: "contractor",
    label: "Contractor / sub-contractor",
    group: "Business payments",
    reference: "Sec. 393(1) Sl. 6(i)",
    legacyReference: "194C",
    rate: 2,
    rateIndividualOrHuf: 1,
    threshold: 30000,
    aggregateThreshold: 100000,
    thresholdPeriod: "year",
    base: "full",
    note: "Applies when a single payment exceeds ₹30,000 or the year's total exceeds ₹1,00,000. Includes labour and manpower supply.",
  },
  {
    id: "commission",
    label: "Commission or brokerage",
    group: "Business payments",
    reference: "Sec. 393(1) Sl. 1(ii)",
    legacyReference: "194H",
    rate: 2,
    threshold: 20000,
    thresholdPeriod: "year",
    base: "full",
    note: "Excludes insurance commission, which has its own entry below.",
  },
  {
    id: "insurance-commission",
    label: "Insurance commission",
    group: "Business payments",
    reference: "Sec. 393(1)",
    legacyReference: "194D",
    rate: 2,
    threshold: 20000,
    thresholdPeriod: "year",
    base: "full",
    note: "Commission for soliciting or procuring insurance business, paid to a resident.",
  },
  {
    id: "rent-building",
    label: "Rent — land, building, furniture",
    group: "Rent",
    reference: "Sec. 393(1) Sl. 2(ii)",
    legacyReference: "194-I",
    rate: 10,
    threshold: 50000,
    thresholdPeriod: "month",
    base: "full",
    note: "Enter the monthly rent. Applies when rent exceeds ₹50,000 for a month or part of a month.",
  },
  {
    id: "rent-machinery",
    label: "Rent — plant, machinery, equipment",
    group: "Rent",
    reference: "Sec. 393(1) Sl. 2(ii)",
    legacyReference: "194-I",
    rate: 2,
    threshold: 50000,
    thresholdPeriod: "month",
    base: "full",
    note: "Enter the monthly rent. Applies when rent exceeds ₹50,000 for a month or part of a month.",
  },
  {
    id: "rent-by-individual",
    label: "Rent paid by an individual / HUF (not under audit)",
    group: "Rent",
    reference: "Sec. 393(1) Sl. 2(i)",
    legacyReference: "194-IB",
    rate: 2,
    threshold: 50000,
    thresholdPeriod: "month",
    base: "full",
    note: "For tenants who are individuals or HUFs not required to deduct tax under the main rent provision.",
  },
  {
    id: "bank-interest",
    label: "Interest — bank / post office / co-operative bank",
    group: "Interest & dividends",
    reference: "Sec. 393(1) Sl. 5(ii)",
    legacyReference: "194A",
    rate: 10,
    threshold: 50000,
    seniorThreshold: 100000,
    thresholdPeriod: "year",
    base: "full",
    note: "Threshold is per bank. Once crossed, TDS applies to the whole interest, not just the excess.",
  },
  {
    id: "other-interest",
    label: "Interest — other payers",
    group: "Interest & dividends",
    reference: "Sec. 393(1) Sl. 5(iii)",
    legacyReference: "194A",
    rate: 10,
    threshold: 10000,
    thresholdPeriod: "year",
    base: "full",
    note: "Interest other than on securities, paid by someone other than a bank or post office.",
  },
  {
    id: "dividend",
    label: "Dividend",
    group: "Interest & dividends",
    reference: "Sec. 393(1)",
    legacyReference: "194",
    rate: 10,
    threshold: 10000,
    thresholdPeriod: "year",
    base: "full",
    note: "Dividend paid by a domestic company to a resident shareholder.",
  },
  {
    id: "property-purchase",
    label: "Purchase of immovable property",
    group: "Large purchases",
    reference: "Sec. 393(1)",
    legacyReference: "194-IA",
    rate: 1,
    threshold: 5000000,
    thresholdOperator: ">=",
    thresholdPeriod: "transaction",
    base: "full",
    note: "Applies when the consideration is ₹50 lakh or more. TDS is on the full consideration.",
  },
  {
    id: "goods-purchase",
    label: "Purchase of goods (buyer turnover above ₹10 crore)",
    group: "Large purchases",
    reference: "Sec. 393(1)",
    legacyReference: "194Q",
    rate: 0.1,
    threshold: 5000000,
    thresholdPeriod: "year",
    base: "excess",
    note: "TDS applies only on the amount above ₹50 lakh in the year.",
  },
  {
    id: "partner-payment",
    label: "Firm / LLP payment to a partner",
    group: "Business payments",
    reference: "Sec. 393(3) Sl. 7",
    legacyReference: "194T",
    rate: 10,
    threshold: 20000,
    thresholdPeriod: "year",
    base: "full",
    note: "Salary, remuneration, commission, bonus or interest paid by a firm to its partner.",
  },
  {
    id: "epf-withdrawal",
    label: "Premature EPF withdrawal",
    group: "Other",
    reference: "Sec. 392(7)",
    legacyReference: "192A",
    rate: 10,
    threshold: 50000,
    thresholdOperator: ">=",
    thresholdPeriod: "transaction",
    base: "full",
    note: "Withdrawal before five years of service, where the amount is ₹50,000 or more.",
  },
];

/* FY 2025-26 used the 1961 Act section numbers; rates and thresholds
 * carried into 2026-27 unchanged, so only the labels differ. */
const PAYMENT_CATEGORIES_2025_26 = PAYMENT_CATEGORIES_2026_27.map((category) => ({
  ...category,
  reference: `Sec. ${category.legacyReference}`,
  legacyReference: category.reference,
}));

const NEW_REGIME = {
  label: "New regime",
  standardDeduction: 75000,
  rebate: { incomeLimit: 1200000, maxRebate: 60000, marginalRelief: true },
  slabs: [
    { upTo: 400000, rate: 0 },
    { upTo: 800000, rate: 5 },
    { upTo: 1200000, rate: 10 },
    { upTo: 1600000, rate: 15 },
    { upTo: 2000000, rate: 20 },
    { upTo: 2400000, rate: 25 },
    { upTo: null, rate: 30 },
  ],
  surcharge: [
    { above: 5000000, rate: 10 },
    { above: 10000000, rate: 15 },
    { above: 20000000, rate: 25 },
  ],
};

const OLD_REGIME = {
  label: "Old regime",
  standardDeduction: 50000,
  rebate: { incomeLimit: 500000, maxRebate: 12500, marginalRelief: false },
  slabsByAge: {
    below60: [
      { upTo: 250000, rate: 0 },
      { upTo: 500000, rate: 5 },
      { upTo: 1000000, rate: 20 },
      { upTo: null, rate: 30 },
    ],
    senior: [
      { upTo: 300000, rate: 0 },
      { upTo: 500000, rate: 5 },
      { upTo: 1000000, rate: 20 },
      { upTo: null, rate: 30 },
    ],
    superSenior: [
      { upTo: 500000, rate: 0 },
      { upTo: 1000000, rate: 20 },
      { upTo: null, rate: 30 },
    ],
  },
  surcharge: [
    { above: 5000000, rate: 10 },
    { above: 10000000, rate: 15 },
    { above: 20000000, rate: 25 },
    { above: 50000000, rate: 37 },
  ],
};

export const TAX_CONFIG = {
  brand: {
    name: "Slabwise",
    tagline: "TDS, clearly calculated.",
    description:
      "Work out salary TDS and TDS on rent, fees, interest and other payments — with the slab-by-slab maths shown, not hidden.",
  },
  defaultYear: "2026-27",
  lastUpdated: "23 December 2026",
  sourceNote:
    "Rates for tax year 2026-27 under the Income-tax Act, 2025 (salary: section 392; other payments: section 393), unchanged from FY 2025-26. Verify against the Income Tax Department before filing or deducting.",
  /* Phase 2 placeholder: Google sign-in is intentionally not wired up.
   * Flip this only when the OAuth client and backend exist. */
  features: { googleAuth: false },

  years: {
    "2026-27": {
      label: "Tax year 2026-27",
      shortLabel: "2026-27",
      actNote: "Income-tax Act, 2025 · Sec. 392 / 393",
      cessRate: 4,
      rounding: 10,
      noPanRate: 20,
      salary: { regimes: { new: NEW_REGIME, old: OLD_REGIME } },
      paymentCategories: PAYMENT_CATEGORIES_2026_27,
    },
    "2025-26": {
      label: "FY 2025-26",
      shortLabel: "2025-26",
      actNote: "Income-tax Act, 1961 · Sec. 192 / 194 series",
      cessRate: 4,
      rounding: 10,
      noPanRate: 20,
      salary: { regimes: { new: NEW_REGIME, old: OLD_REGIME } },
      paymentCategories: PAYMENT_CATEGORIES_2025_26,
    },
  },
};

export default TAX_CONFIG;
