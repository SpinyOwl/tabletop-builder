import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { useEditGroup } from "./useEditGroup";
import { Icon } from "../ui/Icon";
import { unitLabel } from "./units";
import { useScrub } from "./useScrub";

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
  /** One- or two-character label shown inside the field; drag it to scrub. */
  short?: string;
  /** No row label: the caller already labels a group of fields. */
  bare?: boolean;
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
  short,
  bare = false,
}: NumberProps) {
  const { t } = useI18n();
  const group = useEditGroup();
  const scrub = useScrub({
    value,
    step,
    min,
    max,
    onChange,
    onStart: group.onFocus,
    onEnd: group.onBlur,
  });
  // While typing, keep the raw text ("1." or "-"); otherwise show the document value.
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? (value === undefined ? "" : String(round(value)));
  const field = (
    <span
      className={`f-num${short || bare ? " compact" : ""}${bare ? " bare" : ""}`}
      title={short || bare ? label : undefined}
    >
      {short && (
        <span className="f-lab" aria-hidden {...scrub}>
          {short}
        </span>
      )}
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
      {unit && <span className="f-unit">{unitLabel(unit, t)}</span>}
    </span>
  );
  return short || bare ? field : <Row label={label}>{field}</Row>;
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

/** Colour by picker or text; an empty value is shown as an explicit "none". */
interface ColorProps {
  label: string;
  value: string | undefined;
  onChange(v: string | undefined): void;
}

/** Swatch, hex text and a clear button in one field; empty reads as an explicit "none". */
export function ColorInput({ label, value, onChange }: ColorProps) {
  const group = useEditGroup();
  const { t } = useI18n();
  return (
    <span className={`f-color${value ? "" : " none"}`}>
      <input
        type="color"
        aria-label={label}
        value={value && HEX.test(value) ? value : "#000000"}
        {...group}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        value={value ?? ""}
        placeholder={t("common.none")}
        {...group}
        onChange={(e) => onChange(e.target.value.trim() || undefined)}
      />
      {value && (
        <button
          type="button"
          className="icon-btn"
          title={t("editor.clearColor")}
          onClick={(e) => {
            e.preventDefault();
            onChange(undefined);
          }}
        >
          <Icon of={X} size={12} />
        </button>
      )}
    </span>
  );
}

export function ColorField(props: ColorProps) {
  return (
    <Row label={props.label}>
      <ColorInput {...props} />
    </Row>
  );
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  /** Options with the same group follow each other under its heading. */
  group?: string;
  disabled?: boolean;
}

function optionElement<T extends string>(o: SelectOption<T>) {
  return (
    <option key={o.value} value={o.value} disabled={o.disabled}>
      {o.label}
    </option>
  );
}

/** Ungrouped options as they are; runs of one group inside an optgroup. */
function optionElements<T extends string>(options: readonly SelectOption<T>[]) {
  const runs: { group: string | undefined; options: SelectOption<T>[] }[] = [];
  for (const o of options) {
    const last = runs.at(-1);
    if (last && last.group === o.group) last.options.push(o);
    else runs.push({ group: o.group, options: [o] });
  }
  return runs.map((run, i) =>
    run.group === undefined ? (
      run.options.map(optionElement)
    ) : (
      <optgroup key={`${run.group}-${i}`} label={run.group}>
        {run.options.map(optionElement)}
      </optgroup>
    ),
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
  options: readonly SelectOption<T>[];
  onChange(v: T): void;
}) {
  return (
    <Row label={label}>
      <select value={value} onChange={(e) => onChange(e.target.value as T)}>
        {optionElements(options)}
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

interface SectionProps {
  title: string;
  children: ReactNode;
  /** Shown next to the title while the section is collapsed. */
  summary?: string;
  defaultOpen?: boolean;
}

export function Section({ title, children, summary, defaultOpen = true }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="i-section">
      <h3 className="label">
        <button
          type="button"
          className="i-toggle"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon of={open ? ChevronDown : ChevronRight} size={12} />
          {title}
        </button>
        {!open && summary && <span className="i-summary">{summary}</span>}
      </h3>
      {open && children}
    </section>
  );
}
