import { useState } from "react";
import { formatIndian } from "../lib/format.js";
import { num } from "../lib/calculator.js";

/**
 * Rupee input that shows Indian digit grouping (18,00,000) when blurred
 * and plain digits while typing.
 */
export default function MoneyInput({ id, value, onChange, placeholder = "0" }) {
  const [focused, setFocused] = useState(false);
  const display = focused
    ? value === "" || value === 0
      ? ""
      : String(value)
    : formatIndian(value);

  return (
    <div className="money-input">
      <span aria-hidden="true">₹</span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        value={display}
        onFocus={(event) => {
          setFocused(true);
          event.target.select();
        }}
        onBlur={() => setFocused(false)}
        onChange={(event) => {
          const parsed = num(event.target.value);
          onChange(event.target.value.trim() === "" ? "" : parsed);
        }}
      />
    </div>
  );
}

export function Chips({ options, onPick }) {
  return (
    <div className="chips">
      {options.map((option) => (
        <button key={option.value} type="button" onClick={() => onPick(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Switch({ label, hint, checked, onChange }) {
  return (
    <div className="toggle-row">
      <div>
        <span className="toggle-label">{label}</span>
        {hint ? <p className="field-hint">{hint}</p> : null}
      </div>
      <button
        type="button"
        className={`switch ${checked ? "is-on" : ""}`}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
      >
        <span />
      </button>
    </div>
  );
}
