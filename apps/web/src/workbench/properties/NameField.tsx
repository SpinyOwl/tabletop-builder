import { useState } from "react";
import { Row } from "../../editor/fields";

interface Props {
  label: string;
  value: string;
  /** Called on Enter or leaving the field; the caller may refuse an empty or taken name. */
  onCommit(name: string): void;
}

/** A name edited as a draft and committed once, so a rename never sees half-typed text. */
export function NameField({ label, value, onCommit }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft !== value) onCommit(draft);
    setDraft(null);
  };
  return (
    <Row label={label}>
      <input
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") setDraft(null);
        }}
      />
    </Row>
  );
}
