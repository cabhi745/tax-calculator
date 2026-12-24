const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const fmt = (value) => "₹" + inr.format(Math.round(value));
export const formatIndian = (value) => (value ? inr.format(value) : "");

function trim(n) {
  return (Math.round(n * 100) / 100).toString().replace(/\.0+$/, "");
}

export function compact(value) {
  if (value >= 10000000) return "₹" + trim(value / 10000000) + " Cr";
  if (value >= 100000) return "₹" + trim(value / 100000) + "L";
  if (value >= 1000) return "₹" + trim(value / 1000) + "k";
  return fmt(value);
}

export function wordsHint(value, period = "a year") {
  if (!value) return "";
  const suffix = period ? " " + period : "";
  if (value >= 10000000) return "That's " + trim(value / 10000000) + " crore" + suffix + ".";
  if (value >= 100000) return "That's " + trim(value / 100000) + " lakh" + suffix + ".";
  return "";
}

export function thresholdText(category) {
  if (!category.threshold) return "No threshold";
  const operator = category.thresholdOperator === ">=" ? "≥ " : "Above ";
  const period =
    category.thresholdPeriod === "month"
      ? " / month"
      : category.thresholdPeriod === "year"
        ? " / year"
        : "";
  let text = operator + compact(category.threshold) + period;
  if (category.aggregateThreshold) {
    text += " single, or above " + compact(category.aggregateThreshold) + " / year";
  }
  if (category.seniorThreshold) {
    text += " (" + compact(category.seniorThreshold) + " for senior citizens)";
  }
  return text;
}

export function rateText(category) {
  if (category.rateIndividualOrHuf !== undefined) {
    return category.rateIndividualOrHuf + "% / " + category.rate + "%";
  }
  return category.rate + "%";
}
