import { useState } from "react";
import { Input } from "@/components/ui/input";
import { formatAmount } from "@/lib/cost-data";

/**
 * Money field (PRD 3.3.1, 3.4.1): English numerals only, shown in financial format
 * ("1,500,000") when not being edited. `value` is the plain number as a string.
 */
export function AmountInput({
  id, value, onChange, onInvalidChar, placeholder = "Enter amount", disabled, className, "aria-invalid": invalid,
}: {
  id?: string;
  value: string;
  onChange: (raw: string) => void;
  /** Called when the user types anything but English digits (e.g. Arabic numerals). */
  onInvalidChar?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const shown = !focused && value !== "" && !Number.isNaN(Number(value)) ? formatAmount(Number(value)) : value;
  return (
    <Input
      id={id}
      inputMode="decimal"
      autoComplete="off"
      value={shown}
      disabled={disabled}
      placeholder={placeholder}
      aria-invalid={invalid}
      className={className}
      onFocus={(e) => {
        const el = e.currentTarget;
        const allSelected = el.value !== "" && el.selectionStart === 0 && el.selectionEnd === el.value.length;
        setFocused(true);
        // Dropping the commas clears the selection Tab makes, so typing would append to the old amount.
        if (allSelected) requestAnimationFrame(() => el.select());
      }}
      onBlur={() => setFocused(false)}
      onChange={(e) => {
        const raw = e.target.value.replace(/,/g, "");
        if (!/^\d*(\.\d{0,2})?$/.test(raw)) { onInvalidChar?.(); return; }
        onChange(raw);
      }}
    />
  );
}
