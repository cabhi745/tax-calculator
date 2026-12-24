import MoneyInput, { Chips, Switch } from "./MoneyInput.jsx";
import { rateText, wordsHint } from "../lib/format.js";

const AMOUNT_CHIPS = [
  { label: "₹50k", value: 50000 },
  { label: "₹1L", value: 100000 },
  { label: "₹5L", value: 500000 },
  { label: "₹10L", value: 1000000 },
];

export default function PaymentForm({ yearConfig, category, value, onChange }) {
  const set = (patch) => onChange({ ...value, ...patch });

  const groups = new Map();
  for (const item of yearConfig.paymentCategories) {
    if (!groups.has(item.group)) groups.set(item.group, []);
    groups.get(item.group).push(item);
  }

  const amountLabel =
    category.thresholdPeriod === "month"
      ? "Monthly amount"
      : category.thresholdPeriod === "transaction"
        ? "Transaction amount"
        : "Payment amount";

  return (
    <form id="panel-payment" role="tabpanel" aria-labelledby="tab-payment" noValidate onSubmit={(event) => event.preventDefault()}>
      <div className="field">
        <label htmlFor="paymentCategory">What are you paying for?</label>
        <select
          id="paymentCategory"
          value={value.categoryId}
          onChange={(event) => set({ categoryId: event.target.value })}
        >
          {[...groups.entries()].map(([group, categories]) => (
            <optgroup key={group} label={group}>
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label} — {rateText(item)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <p className="category-note">{category.note}</p>
      </div>

      <div className="field">
        <label htmlFor="paymentAmount">{amountLabel}</label>
        <MoneyInput
          id="paymentAmount"
          value={value.amount}
          onChange={(amount) => set({ amount })}
        />
        <p className="field-hint">{wordsHint(Number(value.amount) || 0, category.thresholdPeriod === "month" ? "a month" : category.thresholdPeriod === "transaction" ? "" : "a year")}</p>
        <Chips options={AMOUNT_CHIPS} onPick={(amount) => set({ amount })} />
      </div>

      {category.thresholdPeriod === "year" && (
        <div className="field">
          <label htmlFor="alreadyPaid">
            Already paid to them this year <span className="optional">optional</span>
          </label>
          <MoneyInput
            id="alreadyPaid"
            value={value.alreadyPaid}
            onChange={(alreadyPaid) => set({ alreadyPaid })}
          />
          <p className="field-hint">Used only to check whether the threshold is crossed.</p>
        </div>
      )}

      {category.rateIndividualOrHuf !== undefined && (
        <fieldset className="field">
          <legend>Who are you paying?</legend>
          <div className="segmented">
            {[
              ["individual", "Individual / HUF"],
              ["other", "Company / other"],
            ].map(([key, label]) => (
              <label key={key}>
                <input
                  type="radio"
                  name="payeeType"
                  value={key}
                  checked={value.payeeType === key}
                  onChange={() => set({ payeeType: key })}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {category.seniorThreshold ? (
        <Switch
          label="Senior citizen"
          hint="Age 60 or above — a higher threshold applies."
          checked={value.isSeniorCitizen}
          onChange={(isSeniorCitizen) => set({ isSeniorCitizen })}
        />
      ) : null}

      <Switch
        label="PAN available"
        hint={
          value.hasPan
            ? "Normal rate applies."
            : `Without PAN, the rate rises to ${yearConfig.noPanRate}% (or the normal rate, if higher).`
        }
        checked={value.hasPan}
        onChange={(hasPan) => set({ hasPan })}
      />
    </form>
  );
}
