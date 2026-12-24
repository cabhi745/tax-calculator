/*
 * Pure calculation engine. Contains NO tax rates, slabs or thresholds —
 * everything is read from src/config/tax.config.js so a Budget change is a
 * one-file edit.
 */

export function num(value) {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? value : 0;
  const cleaned = String(value ?? "").replace(/,/g, "").trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function slabBreakdown(taxableIncome, slabs) {
  let previousLimit = 0;
  let totalTax = 0;
  const rows = slabs.map((slab) => {
    const limit = slab.upTo === null ? Infinity : slab.upTo;
    const incomeInSlab = Math.max(0, Math.min(taxableIncome, limit) - previousLimit);
    const tax = (incomeInSlab * slab.rate) / 100;
    totalTax += tax;
    const row = { from: previousLimit, upTo: slab.upTo, rate: slab.rate, incomeInSlab, tax };
    if (limit !== Infinity) previousLimit = limit;
    return row;
  });
  return { rows, totalTax };
}

function surchargeRateFor(taxableIncome, surchargeTable) {
  let rate = 0;
  for (const entry of surchargeTable || []) {
    if (taxableIncome > entry.above) rate = entry.rate;
  }
  return rate;
}

/**
 * Salary TDS estimate for a resident individual.
 * input: { grossSalary, otherIncome, deductions, regime, ageGroup,
 *          tdsAlreadyDeducted, monthsRemaining }
 * `deductions` excludes the standard deduction (added from config).
 */
export function calculateSalary(yearConfig, input) {
  const grossSalary = num(input.grossSalary);
  const otherIncome = num(input.otherIncome);
  const deductions = num(input.deductions);
  const regimeKey = input.regime === "old" ? "old" : "new";
  const regime = yearConfig.salary.regimes[regimeKey];
  const slabs =
    regimeKey === "old"
      ? regime.slabsByAge[input.ageGroup] || regime.slabsByAge.below60
      : regime.slabs;

  const standardDeduction = grossSalary > 0 ? regime.standardDeduction : 0;
  const taxableIncome = Math.max(
    0,
    grossSalary - standardDeduction + otherIncome - deductions
  );

  const { rows, totalTax: slabTax } = slabBreakdown(taxableIncome, slabs);

  const rebate = regime.rebate;
  let rebateAmount = 0;
  let marginalReliefApplied = false;
  let taxAfterRebate = slabTax;
  if (taxableIncome <= rebate.incomeLimit) {
    rebateAmount = Math.min(slabTax, rebate.maxRebate);
    taxAfterRebate = slabTax - rebateAmount;
  } else if (rebate.marginalRelief) {
    const capped = Math.min(slabTax, taxableIncome - rebate.incomeLimit);
    marginalReliefApplied = capped < slabTax;
    taxAfterRebate = capped;
  }

  const surchargeRate = surchargeRateFor(taxableIncome, regime.surcharge);
  const surcharge = (taxAfterRebate * surchargeRate) / 100;
  const cess = ((taxAfterRebate + surcharge) * yearConfig.cessRate) / 100;

  const rounding = yearConfig.rounding || 1;
  const totalTax = Math.round((taxAfterRebate + surcharge + cess) / rounding) * rounding;

  const alreadyDeducted = num(input.tdsAlreadyDeducted);
  const monthsRemaining = Math.min(12, Math.max(1, Math.round(num(input.monthsRemaining) || 12)));
  const balanceTax = Math.max(0, totalTax - alreadyDeducted);
  const monthlyTds = balanceTax / monthsRemaining;

  const totalIncome = grossSalary + otherIncome;
  return {
    regime: regimeKey,
    standardDeduction,
    taxableIncome,
    slabRows: rows,
    slabTax,
    rebateAmount,
    marginalReliefApplied,
    taxAfterRebate,
    surchargeRate,
    surcharge,
    cessRate: yearConfig.cessRate,
    cess,
    totalTax,
    alreadyDeducted,
    balanceTax,
    monthsRemaining,
    monthlyTds,
    effectiveRate: totalIncome > 0 ? (totalTax / totalIncome) * 100 : 0,
    annualTakeHome: Math.max(0, grossSalary - totalTax),
  };
}

/**
 * TDS on a non-salary payment.
 * input: { amount, alreadyPaidThisYear, payeeType, isSeniorCitizen, hasPan }
 * `amount` is this payment (monthly rent for rent categories).
 */
export function calculatePayment(yearConfig, category, input) {
  const amount = num(input.amount);
  const alreadyPaid = category.thresholdPeriod === "month" ? 0 : num(input.alreadyPaidThisYear);
  const cumulative = amount + alreadyPaid;

  const threshold =
    input.isSeniorCitizen && category.seniorThreshold
      ? category.seniorThreshold
      : category.threshold;
  const operator = category.thresholdOperator || ">";
  const crosses = (value, limit) => (operator === ">=" ? value >= limit : value > limit);

  let applies = crosses(cumulative, threshold);
  if (category.aggregateThreshold) {
    applies = crosses(amount, threshold) || crosses(cumulative, category.aggregateThreshold);
  }
  if (threshold === 0) applies = amount > 0;

  const baseRate =
    input.payeeType === "individual" && category.rateIndividualOrHuf !== undefined
      ? category.rateIndividualOrHuf
      : category.rate;
  let rate = baseRate;

  const noPanApplied = input.hasPan === false && applies;
  if (noPanApplied) rate = Math.max(rate, yearConfig.noPanRate);

  let taxableBase = 0;
  if (applies) {
    taxableBase =
      category.base === "excess"
        ? Math.max(0, cumulative - threshold) - Math.max(0, alreadyPaid - threshold)
        : amount;
  }

  const tds = Math.round((taxableBase * rate) / 100);
  return {
    applies,
    rate,
    baseRate,
    noPanApplied,
    threshold,
    cumulative,
    taxableBase,
    tds,
    netPayable: amount - tds,
    crossedThisPayment:
      applies &&
      alreadyPaid > 0 &&
      !(
        category.aggregateThreshold
          ? crosses(alreadyPaid, category.aggregateThreshold)
          : crosses(alreadyPaid, threshold)
      ),
  };
}
