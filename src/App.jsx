import { useEffect, useMemo, useRef, useState } from "react";
import { TAX_CONFIG } from "./config/tax.config.js";
import { calculatePayment, calculateSalary, num } from "./lib/calculator.js";
import { fmt } from "./lib/format.js";
import SalaryForm from "./components/SalaryForm.jsx";
import PaymentForm from "./components/PaymentForm.jsx";
import { PaymentResult, SalaryResult } from "./components/ResultPanel.jsx";
import RateChart, { Faq } from "./components/RateChart.jsx";

function initialStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return {
    year: TAX_CONFIG.years[params.get("year")] ? params.get("year") : TAX_CONFIG.defaultYear,
    mode: params.get("mode") === "payment" ? "payment" : "salary",
    salary: {
      grossSalary: num(params.get("salary")) || 1800000,
      otherIncome: "",
      deductions: "",
      regime: params.get("regime") === "old" ? "old" : "new",
      ageGroup: "below60",
      tdsAlreadyDeducted: "",
      monthsRemaining: 12,
    },
    payment: {
      categoryId: TAX_CONFIG.years[TAX_CONFIG.defaultYear].paymentCategories.some(
        (item) => item.id === params.get("type")
      )
        ? params.get("type")
        : TAX_CONFIG.years[TAX_CONFIG.defaultYear].paymentCategories[0].id,
      amount: num(params.get("amount")) || 100000,
      alreadyPaid: "",
      payeeType: "individual",
      isSeniorCitizen: false,
      hasPan: true,
    },
  };
}


function Coin({ className, label = "₹" }) {
  return (
    <svg className={`coin ${className}`} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`coin-face-${className}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#ffe9b8" />
          <stop offset="55%" stopColor="#f6b84c" />
          <stop offset="100%" stopColor="#d98a1f" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="47" fill={`url(#coin-face-${className})`} />
      <circle cx="50" cy="50" r="41" fill="none" stroke="#b96f06" strokeWidth="1.6" strokeDasharray="3 4" opacity=".65" />
      <circle cx="50" cy="50" r="34" fill="none" stroke="#fff3d6" strokeWidth="1.4" opacity=".8" />
      <text x="50" y="63" textAnchor="middle" fontFamily="Sora, sans-serif" fontSize="34" fontWeight="800" fill="#8a5203">
        {label}
      </text>
    </svg>
  );
}

function MoneyBackdrop() {
  return (
    <div className="money-backdrop" aria-hidden="true">
      <Coin className="coin-a" />
      <Coin className="coin-b" label="%" />
      <Coin className="coin-c" />
      <Coin className="coin-d" label="₹" />
      <svg className="banknote" viewBox="0 0 340 170" focusable="false">
        <rect x="4" y="4" width="332" height="162" rx="14" fill="none" stroke="rgba(246,184,76,.5)" strokeWidth="2" />
        <rect x="18" y="18" width="304" height="134" rx="10" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1.4" strokeDasharray="5 6" />
        <circle cx="170" cy="85" r="42" fill="none" stroke="rgba(246,184,76,.55)" strokeWidth="2" />
        <circle cx="170" cy="85" r="33" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="1.2" />
        <text x="170" y="99" textAnchor="middle" fontFamily="Sora, sans-serif" fontSize="38" fontWeight="800" fill="rgba(246,184,76,.75)">₹</text>
        <text x="34" y="48" fontFamily="IBM Plex Mono, monospace" fontSize="15" fill="rgba(255,255,255,.55)">500</text>
        <text x="282" y="140" fontFamily="IBM Plex Mono, monospace" fontSize="15" fill="rgba(255,255,255,.55)">500</text>
      </svg>
      <svg className="growth-line" viewBox="0 0 520 180" focusable="false">
        <polyline points="0,160 90,132 170,142 260,96 350,104 440,48 520,18" fill="none" stroke="rgba(246,184,76,.55)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="0,160 90,132 170,142 260,96 350,104 440,48 520,18 520,180 0,180" fill="rgba(246,184,76,.08)" stroke="none" />
        <circle cx="440" cy="48" r="6" fill="#f6b84c" />
        <circle cx="260" cy="96" r="5" fill="#f6b84c" opacity=".8" />
      </svg>
    </div>
  );
}

export default function App() {
  const [initial] = useState(initialStateFromUrl);
  const [year, setYear] = useState(initial.year);
  const [mode, setMode] = useState(initial.mode);
  const [salary, setSalary] = useState(initial.salary);
  const [payment, setPayment] = useState(initial.payment);
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const yearConfig = TAX_CONFIG.years[year];
  const category =
    yearConfig.paymentCategories.find((item) => item.id === payment.categoryId) ||
    yearConfig.paymentCategories[0];

  const salaryResult = useMemo(
    () => calculateSalary(yearConfig, salary),
    [yearConfig, salary]
  );
  const paymentResult = useMemo(
    () =>
      calculatePayment(yearConfig, category, {
        amount: payment.amount,
        alreadyPaidThisYear: payment.alreadyPaid,
        payeeType: payment.payeeType,
        isSeniorCitizen: payment.isSeniorCitizen,
        hasPan: payment.hasPan,
      }),
    [yearConfig, category, payment]
  );

  const summaryText =
    mode === "salary"
      ? `Salary TDS (${yearConfig.label}, ${yearConfig.salary.regimes[salary.regime].label}): ` +
        `gross ${fmt(num(salary.grossSalary))}, taxable ${fmt(salaryResult.taxableIncome)}, ` +
        `annual tax ${fmt(salaryResult.totalTax)}, monthly TDS about ${fmt(salaryResult.monthlyTds)}. ` +
        `Calculated with ${TAX_CONFIG.brand.name}.`
      : `TDS on ${category.label.toLowerCase()} (${yearConfig.label}, ${category.reference}): ` +
        `payment ${fmt(num(payment.amount))}, rate ${paymentResult.rate}%, ` +
        `TDS ${fmt(paymentResult.tds)}, net payable ${fmt(paymentResult.netPayable)}. ` +
        `Calculated with ${TAX_CONFIG.brand.name}.`;

  const footnote =
    mode === "salary"
      ? salaryResult.totalTax === 0
        ? "No tax to deduct at this income under the chosen regime."
        : "Your employer spreads the annual tax over the remaining salary months, so the actual payslip figure can differ after a bonus or proof submission."
      : paymentResult.crossedThisPayment
        ? "This payment crosses the threshold. For most categories TDS then applies to the whole year's amount, so earlier payments may need an adjustment."
        : "Deposit the TDS by the 7th of the following month and file the quarterly TDS return.";

  useEffect(() => {
    const params = new URLSearchParams({ year, mode });
    if (mode === "salary") {
      params.set("salary", num(salary.grossSalary));
      params.set("regime", salary.regime);
    } else {
      params.set("type", category.id);
      params.set("amount", num(payment.amount));
    }
    window.history.replaceState(null, "", "?" + params.toString());
  }, [year, mode, salary, payment, category.id]);

  function showToast(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2400);
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      const area = document.createElement("textarea");
      area.value = summaryText;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    showToast("Summary copied");
  }

  function pickCategory(categoryId) {
    setPayment((current) => ({ ...current, categoryId }));
    setMode("payment");
    document.getElementById("calculator")?.scrollIntoView({ behavior: "smooth" });
  }

  const mobileLabel = mode === "salary" ? "Monthly TDS" : "TDS to deduct";
  const mobileValue = mode === "salary" ? salaryResult.monthlyTds : paymentResult.tds;

  return (
    <>
      <MoneyBackdrop />
      <a className="skip-link" href="#calculator">
        Skip to calculator
      </a>

      <header className="topbar">
        <a className="brand" href="#" aria-label={`${TAX_CONFIG.brand.name} home`}>
          <span className="brand-mark" aria-hidden="true">
            ₹
          </span>
          <span className="brand-name">{TAX_CONFIG.brand.name}</span>
        </a>
        <nav className="topnav" aria-label="Page">
          <a href="#calculator">Calculator</a>
          <a href="#rates">Rate chart</a>
          <a href="#faq">Questions</a>
        </nav>
        <label className="year-picker">
          <span className="visually-hidden">Tax year</span>
          <select aria-label="Tax year" value={year} onChange={(event) => setYear(event.target.value)}>
            {Object.entries(TAX_CONFIG.years).map(([key, item]) => (
              <option key={key} value={key}>
                {item.shortLabel}
              </option>
            ))}
          </select>
        </label>
      </header>

      <main>
        <section className="hero">
          <p className="eyebrow">
            {yearConfig.label} · {yearConfig.actNote}
          </p>
          <h1>{TAX_CONFIG.brand.tagline}</h1>
          <p className="hero-sub">{TAX_CONFIG.brand.description}</p>
          <ul className="trust-row">
            <li>No sign-up</li>
            <li>Your numbers never leave this browser</li>
            <li>Updated {TAX_CONFIG.lastUpdated}</li>
          </ul>
        </section>

        <section className="calculator" id="calculator" aria-label="TDS calculator">
          <div className="panel input-panel">
            <div className="tabs" role="tablist" aria-label="Calculator type">
              {[
                ["salary", "Salary TDS"],
                ["payment", "Payment TDS"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  role="tab"
                  id={`tab-${key}`}
                  aria-controls={`panel-${key}`}
                  aria-selected={mode === key}
                  onClick={() => setMode(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === "salary" ? (
              <SalaryForm yearConfig={yearConfig} value={salary} onChange={setSalary} />
            ) : (
              <PaymentForm
                yearConfig={yearConfig}
                category={category}
                value={payment}
                onChange={setPayment}
              />
            )}
          </div>

          <aside className="panel result-panel" id="resultPanel" aria-live="polite" aria-label="Result">
            {mode === "salary" ? (
              <SalaryResult
                yearConfig={yearConfig}
                grossSalary={num(salary.grossSalary)}
                result={salaryResult}
              />
            ) : (
              <PaymentResult
                category={category}
                amount={num(payment.amount)}
                result={paymentResult}
              />
            )}
            <div className="result-actions">
              <button type="button" className="btn btn-ghost" onClick={copySummary}>
                Copy summary
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
                Print
              </button>
            </div>
            <p className="result-footnote">{footnote}</p>
          </aside>
        </section>

        <RateChart yearConfig={yearConfig} onPick={pickCategory} />
        <Faq />
      </main>

      <footer>
        <p className="footer-brand">{TAX_CONFIG.brand.name}</p>
        <p>{TAX_CONFIG.sourceNote}</p>
        <p>
          This is an estimate for planning, not tax advice. Special-rate income (for example
          capital gains), surcharge marginal relief, exemptions and lower-deduction certificates
          can change the actual figure.
        </p>
      </footer>

      <a className="mobile-summary" href="#resultPanel" aria-label="Jump to result">
        <span>
          <small>{mobileLabel}</small>
          <strong>{fmt(mobileValue)}</strong>
        </span>
        <span className="go">See breakdown ↑</span>
      </a>

      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}
