import { useState } from "react";
import { Lock, Plus, RotateCcw, X } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import type { HotkeyAction, HotkeyId } from "../keymap/catalog";
import { chordLabel, isMacPlatform, type ChordText } from "../keymap/chord";
import { conflictsOf } from "../keymap/conflicts";
import { keysOf, useKeymap } from "../keymap/keymapStore";
import { usePlatform } from "../platform/context";
import { Icon } from "../ui/Icon";
import { useChordCapture } from "./useChordCapture";

/** Shortcuts a browser tab usually keeps for itself. */
const BROWSER_KEYS = new Set([
  "CmdOrCtrl+N",
  "CmdOrCtrl+T",
  "CmdOrCtrl+W",
  "CmdOrCtrl+Shift+N",
  "CmdOrCtrl+Shift+T",
  "CmdOrCtrl+Shift+W",
  "Ctrl+Tab",
  "Ctrl+Shift+Tab",
]);

interface Pending {
  slot: number;
  chord: ChordText;
  taken: HotkeyId[];
}

interface Props {
  action: HotkeyAction & { id: HotkeyId };
  /** Shown names of other actions, for a conflict. */
  nameOf(id: HotkeyId): string;
}

/** Puts `chord` at `slot` of the action's keys, taking it from `others` first. */
function bind(id: HotkeyId, slot: number, chord: ChordText, others: readonly HotkeyId[]) {
  const { overrides, setKeys } = useKeymap.getState();
  for (const other of others)
    setKeys(
      other,
      keysOf(overrides, other).filter((k) => k !== chord),
    );
  const keys = [...keysOf(useKeymap.getState().overrides, id)];
  keys[slot] = chord;
  setKeys(id, keys);
}

/** One action: its keys as buttons that record a new shortcut, add, remove and reset. */
export function HotkeyRow({ action, nameOf }: Props) {
  const { t } = useI18n();
  const desktop = !!usePlatform().window;
  const mac = isMacPlatform();
  const keys = useKeymap((s) => keysOf(s.overrides, action.id));
  const changed = useKeymap((s) => action.id in s.overrides);
  const [slot, setSlot] = useState<number | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const name = t(action.label);

  const record = (chord: ChordText) => {
    const at = slot!;
    setSlot(null);
    if (keys.includes(chord)) return;
    const taken = conflictsOf(useKeymap.getState().overrides, action.id, chord);
    if (taken.length) setPending({ slot: at, chord, taken });
    else bind(action.id, at, chord, []);
  };
  useChordCapture(slot !== null, record, () => setSlot(null));

  const startRecording = (at: number) => {
    setPending(null);
    setSlot(at);
  };
  const remove = (at: number) => {
    useKeymap.getState().setKeys(
      action.id,
      keys.filter((_, i) => i !== at),
    );
  };
  const label = (chord: ChordText) => chordLabel(chord, mac);
  const browserKey = !desktop && keys.some((k) => BROWSER_KEYS.has(k));

  return (
    <li className="keys-row" data-changed={changed || undefined}>
      <span className="keys-name">
        {name}
        {changed && <span className="keys-mark">{t("keys.changed")}</span>}
      </span>
      <span className="keys-chords">
        {keys.map((chord, i) =>
          action.fixed ? (
            <kbd key={chord}>{label(chord)}</kbd>
          ) : (
            <KeyChip
              key={chord}
              label={label(chord)}
              name={name}
              recording={slot === i}
              onRecord={() => startRecording(i)}
              onRemove={() => remove(i)}
            />
          ),
        )}
        {!action.fixed &&
          keys.length < 2 &&
          (slot === keys.length ? (
            <span className="kbd recording">{t("keys.press")}</span>
          ) : (
            <button
              type="button"
              className="keys-icon"
              aria-label={t("keys.add", { name })}
              onClick={() => startRecording(keys.length)}
            >
              <Icon of={Plus} size={14} />
            </button>
          ))}
        {slot !== null && <span className="keys-hint">{t("keys.pressHint")}</span>}
      </span>
      <span className="keys-tail">
        {action.fixed ? (
          <span title={t("keys.fixed")} aria-label={t("keys.fixed")}>
            <Icon of={Lock} size={14} />
          </span>
        ) : (
          changed && (
            <button
              type="button"
              className="keys-icon"
              aria-label={t("keys.reset", { name })}
              title={t("keys.reset", { name })}
              onClick={() => useKeymap.getState().reset(action.id)}
            >
              <Icon of={RotateCcw} size={14} />
            </button>
          )
        )}
      </span>
      {pending && (
        <ConflictNote
          text={t("keys.conflict", {
            key: label(pending.chord),
            names: pending.taken.map(nameOf).join(", "),
          })}
          onTake={() => {
            bind(action.id, pending.slot, pending.chord, pending.taken);
            setPending(null);
          }}
          onCancel={() => setPending(null)}
        />
      )}
      {browserKey && <div className="keys-note">{t("keys.browserKey")}</div>}
    </li>
  );
}

interface ChipProps {
  label: string;
  name: string;
  recording: boolean;
  onRecord(): void;
  onRemove(): void;
}

/** One key of an action: click to record another shortcut in its place, × to remove it. */
function KeyChip({ label, name, recording, onRecord, onRemove }: ChipProps) {
  const { t } = useI18n();
  return (
    <span className="keys-chip">
      <button
        type="button"
        className="kbd"
        aria-label={t("keys.change", { key: label, name })}
        aria-pressed={recording}
        onClick={onRecord}
      >
        {recording ? t("keys.press") : label}
      </button>
      <button
        type="button"
        className="keys-icon"
        aria-label={t("keys.remove", { key: label, name })}
        onClick={onRemove}
      >
        <Icon of={X} size={12} />
      </button>
    </span>
  );
}

function ConflictNote(props: { text: string; onTake(): void; onCancel(): void }) {
  const { t } = useI18n();
  return (
    <div className="keys-note warn" role="alert">
      {props.text}{" "}
      <button type="button" className="btn small" onClick={props.onTake}>
        {t("keys.take")}
      </button>
      <button type="button" className="btn small" onClick={props.onCancel}>
        {t("common.cancel")}
      </button>
    </div>
  );
}
