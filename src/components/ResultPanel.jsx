import { useEffect, useRef, useState } from "react";
import { compact, fmt, thresholdText } from "../lib/format.js";

function AnimatedAmount({ value }) {
  const [display, setDisplay] = useState(0);
  const previous = useRef(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      previous.current = value;
      setDisplay(value);
      return;
    }
    const from = previous.current;
    const start = performance.now();
    const duration = 380;
    let frame;
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(from + (value - from) * eased);
      if (progress < 1) frame = requestAnimationFrame(step);
      else previous.current = value;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{fmt(display)}</>;
}

function LedgerRow({ label, value, tag, muted, total }) {
  return (
    <div className={`ledger-row ${muted ? "muted" : ""} ${total ? "total" : ""}`}>
      <span>
        {label}
        {tag ? <span className="rate-tag"> {tag}</span> : null}
      </span>
      <span className="dots" />
      <span className="value">{value}</span>
    </div>
  );
}

export function SalaryResult({ yearConfig, grossSalary, result }) {
  const regimeLabel = yearConfig.salary.regimes[result.regime].label;
  return (
    <>
      <p className="result-eyebrow">
        Monthly TDS · {regimeLabel} · {yearConfig.shortLabel}
      </p>
      <p className="result-big">
        <AnimatedAmount value={result.monthlyTds} />
      </p>
      <p className="result-sub">
        Annual tax <strong>{fmt(result.totalTax)}</strong> on taxable income of{" "}
        <strong>{fmt(result.taxableIncome)}</strong> — an effective rate of{" "}
        <strong>{result.effectiveRate.toFixed(1)}%</strong>.
      </p>
      <div className="ledger">
        <LedgerRow label="Gross salary" value={fmt(grossSalary)} />
        <LedgerRow label="Standard deduction" value={"− " + fmt(result.standardDeduction)} muted />
        <LedgerRow label="Taxable income" value={fmt(result.taxableIncome)} />
        <LedgerRow label="Tax at slab rates" value={fmt(result.slabTax)} />
        {result.rebateAmount > 0 && (
          <LedgerRow label="Rebate" value={"− " + fmt(result.rebateAmount)} muted />
        )}
        {result.marginalReliefApplied && (
          <LedgerRow label="Marginal relief" value={"− " + fmt(result.slabTax - result.taxAfterRebate)} muted />
        )}
        {result.surcharge > 0 && (
          <LedgerRow label="Surcharge" value={fmt(result.surcharge)} tag={result.surchargeRate + "%"} />
        )}
        <LedgerRow label="Health & education cess" value={fmt(result.cess)} tag={result.cessRate + "%"} />
        <LedgerRow label="Total tax for the year" value={fmt(result.totalTax)} total />
        {result.alreadyDeducted > 0 && (
          <LedgerRow label="Already deducted" value={"− " + fmt(result.alreadyDeducted)} muted />
        )}
        <LedgerRow
          label={`Balance over ${result.monthsRemaining} month${result.monthsRemaining === 1 ? "" : "s"}`}
          value={fmt(result.balanceTax)}
        />
        <LedgerRow label="Approx. annual take-home" value={fmt(result.annualTakeHome)} muted />
      </div>
      <div className="slab-bars">
        <h3>Where the tax comes from</h3>
        {result.slabRows.map((row) => {
          const width = result.slabTax > 0 ? (row.tax / result.slabTax) * 100 : 0;
          const range =
            row.upTo === null
              ? `Above ${compact(row.from)}`
              : `${compact(row.from)} – ${compact(row.upTo)}`;
          return (
            <div key={range} className={`slab-bar-row ${row.tax === 0 ? "is-empty" : ""}`}>
              <span className="range">
                {range} · {row.rate}%
              </span>
              <span className="slab-track">
                <span className="slab-fill" style={{ display: "block", width: width + "%" }} />
              </span>
              <span className="amount">{row.tax ? fmt(row.tax) : "—"}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function PaymentResult({ category, amount, result }) {
  return (
    <>
      <p className="result-eyebrow">TDS to deduct · {category.label}</p>
      <p className="result-big">
        <AnimatedAmount value={result.tds} />
      </p>
      <p className="result-sub">
        Pay <strong>{fmt(result.netPayable)}</strong> to the recipient and deposit{" "}
        <strong>{fmt(result.tds)}</strong> as TDS.
      </p>
      {result.applies ? (
        <span className="verdict applies">TDS applies · {category.reference}</span>
      ) : (
        <span className="verdict clear">
          {result.threshold > 0
            ? `No TDS — below the ${compact(result.threshold)} threshold`
            : "No TDS on a nil payment"}
        </span>
      )}
      <div className="ledger">
        <LedgerRow label="Payment amount" value={fmt(amount)} />
        <LedgerRow label="Threshold" value={thresholdText(category)} muted />
        <LedgerRow label="Amount TDS is calculated on" value={fmt(result.taxableBase)} />
        <LedgerRow
          label={result.applies ? "Rate applied" : "Rate"}
          value={result.rate + "%"}
          tag={result.noPanApplied ? "no PAN" : category.legacyReference ? "earlier " + category.legacyReference : ""}
        />
        <LedgerRow label="TDS" value={fmt(result.tds)} total />
        <LedgerRow label="Net payable" value={fmt(result.netPayable)} />
      </div>
    </>
  );
}
