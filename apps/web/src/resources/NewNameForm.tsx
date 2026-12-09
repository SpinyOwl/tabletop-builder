import { useState, type FormEvent } from "react";

interface Props {
  label: string;
  placeholder: string;
  submitLabel: string;
  accepts(name: string): boolean;
  onAdd(name: string): void;
}

/** One-field form that adds a named entry once the name is accepted. */
export function NewNameForm({ label, placeholder, submitLabel, accepts, onAdd }: Props) {
  const [name, setName] = useState("");
  const valid = accepts(name);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onAdd(name);
    setName("");
  };
  return (
    <form className="toolbar" onSubmit={submit}>
      <input
        placeholder={placeholder}
        aria-label={label}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button type="submit" className="btn small" disabled={!valid}>
        + {submitLabel}
      </button>
    </form>
  );
}
