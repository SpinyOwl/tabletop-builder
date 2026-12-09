import { useState, type ReactNode } from "react";
import { useProjectStore } from "../state/context";

/** Groups typing in one field into a single undo step. */
function useEditGroup() {
  const store = useProjectStore();
  return {
    onFocus: () => store.getState().begin(),
    onBlur: () => store.getState().commit(),
  };
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="f-row">
      <span className="f-label">{label}</span>
      {children}
    </label>
  );
}

interface NumberProps {
  label: string;
  value: number | undefined;
  onChange(v: number): void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  placeholder?: string;
}

export function NumberField({
  label,
  value,
  onChange,
  step = 0.5,
  min,
  max,
  unit,
  placeholder,
}: NumberProps) {
  const group = useEditGroup();
  // While typing, keep the raw text ("1." or "-"); otherwise show the document value.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? (value === undefined ? "" : String(round(value)));
  return (
    <Row label={label}>
      <span className="f-num">
        <input
          type="number"
          aria-label={label}
          inputMode="decimal"
          value={text}
          step={step}
          min={min}
          max={max}
          placeholder={placeholder}
          onFocus={group.onFocus}
          onBlur={() => {
            setDraft(null);
            group.onBlur();
          }}
          onChange={(e) => {
            setDraft(e.target.value);
            const v = Number.parseFloat(e.target.value);
            if (Number.isFinite(v)) onChange(v);
          }}
        />
        {unit && <span className="f-unit">{unit}</span>}
      </span>
    </Row>
  );
}

function round(v: number) {
  return Math.round(v * 1000) / 1000;
}

export function TextField({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string;
  value: string;
  onChange(v: string): void;
  multiline?: boolean;
}) {
  const group = useEditGroup();
  return (
    <Row label={label}>
      {multiline ? (
        <textarea value={value} rows={4} {...group} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input value={value} {...group} onChange={(e) => onChange(e.target.value)} />
      )}
    </Row>
  );
}

const HEX = /^#[0-9a-f]{6}$/i;

export function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | undefined;
  onChange(v: string | undefined): void;
}) {
  const group = useEditGroup();
  return (
    <Row label={label}>
      <span className="f-color">
        <input
          type="color"
          aria-label={label}
          value={value && HEX.test(value) ? value : "#000000"}
          {...group}
          onChange={(e) => onChange(e.target.value)}
        />
        <input
          value={value ?? ""}
          placeholder="none"
          {...group}
          onChange={(e) => onChange(e.target.value.trim() || undefined)}
        />
      </span>
    </Row>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange(v: T): void;
}) {
  return (
    <Row label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Row>
  );
}

export function CheckField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange(v: boolean): void;
}) {
  return (
    <label className="f-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="i-section">
      <h3 className="label">{title}</h3>
      {children}
    </section>
  );
}
