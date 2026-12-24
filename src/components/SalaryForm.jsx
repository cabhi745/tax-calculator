import MoneyInput, { Chips } from "./MoneyInput.jsx";
import { compact, fmt, wordsHint } from "../lib/format.js";

const SALARY_CHIPS = [
  { label: "₹8L", value: 800000 },
  { label: "₹12.75L", value: 1275000 },
  { label: "₹18L", value: 1800000 },
  { label: "₹25L", value: 2500000 },
  { label: "₹50L", value: 5000000 },
];

export default function SalaryForm({ yearConfig, value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const regimeConfig = yearConfig.salary.regimes[value.regime];
  const gross = Number(value.grossSalary) || 0;

  return (
    <form id="panel-salary" role="tabpanel" aria-labelledby="tab-salary" noValidate onSubmit={(event) => event.preventDefault()}>
      <div className="field">
        <label htmlFor="grossSalary">Annual gross salary</label>
        <MoneyInput
          id="grossSalary"
          value={value.grossSalary}
          onChange={(grossSalary) => set({ grossSalary })}
        />
        <p className="field-hint">{wordsHint(gross)}</p>
        <input
          type="range"
          min="300000"
          max="5000000"
          step="10000"
          value={Math.min(5000000, Math.max(300000, gross || 300000))}
          aria-label="Annual gross salary slider"
          onChange={(event) => set({ grossSalary: Number(event.target.value) })}
        />
        <Chips options={SALARY_CHIPS} onPick={(grossSalary) => set({ grossSalary })} />
      </div>

      <fieldset className="field">
        <legend>Tax regime</legend>
        <div className="segmented">
          {Object.entries(yearConfig.salary.regimes).map(([key, regime]) => (
            <label key={key}>
              <input
                type="radio"
                name="regime"
                value={key}
                checked={value.regime === key}
                onChange={() => set({ regime: key })}
              />
              <span>{regime.label}</span>
            </label>
          ))}
        </div>
        <p className="field-hint">
          {value.regime === "new"
            ? `Default regime. Standard deduction ${fmt(regimeConfig.standardDeduction)}; rebate makes tax nil up to ${compact(regimeConfig.rebate.incomeLimit)} of taxable income.`
            : `Standard deduction ${fmt(regimeConfig.standardDeduction)}. Worth it only if your exemptions and deductions are large.`}
        </p>
      </fieldset>

      {value.regime === "old" && (
        <div className="field">
          <label htmlFor="ageGroup">Age group</label>
          <select
            id="ageGroup"
            value={value.ageGroup}
            onChange={(event) => set({ ageGroup: event.target.value })}
          >
            <option value="below60">Below 60</option>
            <option value="senior">60 to 79 (senior citizen)</option>
            <option value="superSenior">80 or above</option>
          </select>
        </div>
      )}

      <div className="field-grid">
        <div className="field">
          <label htmlFor="otherIncome">
            Other income <span className="optional">optional</span>
          </label>
          <MoneyInput
            id="otherIncome"
            value={value.otherIncome}
            onChange={(otherIncome) => set({ otherIncome })}
          />
          <p className="field-hint">Interest, rent received, etc. taxed at slab rates.</p>
        </div>
        <div className="field">
          <label htmlFor="deductions">
            Deductions <span className="optional">optional</span>
          </label>
          <MoneyInput
            id="deductions"
            value={value.deductions}
            onChange={(deductions) => set({ deductions })}
          />
          <p className="field-hint">
            {value.regime === "new"
              ? "Only limited deductions apply here, e.g. employer NPS contribution. Standard deduction is added automatically."
              : "80C, 80D, HRA exemption, home-loan interest and similar. Standard deduction is added automatically."}
          </p>
        </div>
      </div>

      <details className="advanced">
        <summary>Already deducted some TDS this year?</summary>
        <div className="field-grid">
          <div className="field">
            <label htmlFor="tdsAlreadyDeducted">TDS already deducted</label>
            <MoneyInput
              id="tdsAlreadyDeducted"
              value={value.tdsAlreadyDeducted}
              onChange={(tdsAlreadyDeducted) => set({ tdsAlreadyDeducted })}
            />
          </div>
          <div className="field">
            <label htmlFor="monthsRemaining">Months left in the year</label>
            <select
              id="monthsRemaining"
              value={value.monthsRemaining}
              onChange={(event) => set({ monthsRemaining: Number(event.target.value) })}
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((months) => (
                <option key={months} value={months}>
                  {months} month{months === 1 ? "" : "s"}
                </option>
              ))}
            </select>
            <p className="field-hint">The balance is spread over these months.</p>
          </div>
        </div>
      </details>
    </form>
  );
}
