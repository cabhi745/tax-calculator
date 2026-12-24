import { rateText, thresholdText } from "../lib/format.js";

export default function RateChart({ yearConfig, onPick }) {
  return (
    <section className="section" id="rates">
      <div className="section-head">
        <h2>TDS rate chart · {yearConfig.shortLabel}</h2>
        <p>Resident payees, PAN furnished. Tap any row to load it into the calculator.</p>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Payment</th>
              <th scope="col">Reference</th>
              <th scope="col">Threshold</th>
              <th scope="col" className="num">
                Rate
              </th>
            </tr>
          </thead>
          <tbody>
            {yearConfig.paymentCategories.map((category) => (
              <tr key={category.id} onClick={() => onPick(category.id)}>
                <td>
                  <button
                    type="button"
                    className="row-pick"
                    aria-label={`Calculate TDS for ${category.label}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onPick(category.id);
                    }}
                  >
                    {category.label}
                  </button>
                </td>
                <td>
                  <span className="ref">{category.reference}</span>
                  <span className="legacy">earlier {category.legacyReference}</span>
                </td>
                <td>{thresholdText(category)}</td>
                <td className="num">
                  <span className="rate">{rateText(category)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const FAQS = [
  {
    question: "Is TDS the final tax?",
    answer:
      "No. TDS is tax collected in advance and credited against your final income-tax liability when you file your return. If more was deducted than you owe, the excess comes back as a refund.",
  },
  {
    question: "Why is salary TDS different every few months?",
    answer:
      "Your employer estimates your full-year tax and spreads it over the remaining salary months. A bonus, a raise, or submitting investment proofs late changes the estimate, so the monthly deduction changes with it.",
  },
  {
    question: "What happens if the threshold is crossed mid-year?",
    answer:
      "For most payments, once the year's total crosses the threshold, TDS applies to the whole amount — including earlier payments on which nothing was deducted. The deductor usually adjusts for that in the next payment.",
  },
  {
    question: "Does this calculator store my salary?",
    answer:
      "No. Every calculation runs in your browser. There is no account, no server call and nothing to leak.",
  },
];

export function Faq() {
  return (
    <section className="section faq" id="faq">
      <div className="section-head">
        <h2>Common questions</h2>
      </div>
      {FAQS.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </section>
  );
}
