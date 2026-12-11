/**
 * A shortcut as stored: modifiers and one key joined by "+", in Tauri's
 * accelerator syntax ("CmdOrCtrl+Shift+Z", "Ctrl+Tab", "F5", "Plus").
 */
export type ChordText = string;

export interface Chord {
  /** Ctrl, or ⌘ on a Mac. */
  mod: boolean;
  /** The Ctrl key itself, on every platform. */
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  /** "A"–"Z", "0"–"9", a named key ("Enter", "F5") or a character ("Plus", "/", "?"). */
  key: string;
}

const NAMED_KEYS = new Set([
  "Enter",
  "Space",
  "Tab",
  "Escape",
  "Delete",
  "Backspace",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
  "PageUp",
  "PageDown",
  "Insert",
  "ContextMenu",
]);
const FUNCTION_KEY = /^F([1-9]|1\d|2[0-4])$/;
const LETTER_OR_DIGIT = /^[A-Z0-9]$/;

/** US characters of the punctuation keys, unshifted and shifted, by `KeyboardEvent.code`. */
const CODE_CHARACTERS: Record<string, readonly [string, string]> = {
  Minus: ["-", "_"],
  Equal: ["=", "+"],
  BracketLeft: ["[", "{"],
  BracketRight: ["]", "}"],
  Backslash: ["\\", "|"],
  Semicolon: [";", ":"],
  Quote: ["'", '"'],
  Comma: [",", "<"],
  Period: [".", ">"],
  Slash: ["/", "?"],
  Backquote: ["`", "~"],
};

/** "+" separates the parts, so the plus key is spelled "Plus", as in Tauri. */
const characterKey = (c: string) => (c === "+" ? "Plus" : c);

/** A character key already says whether Shift was down ("?" is Shift+/). */
function isCharacterKey(key: string): boolean {
  return !LETTER_OR_DIGIT.test(key) && !NAMED_KEYS.has(key) && !FUNCTION_KEY.test(key);
}

function isValidKey(key: string): boolean {
  if (LETTER_OR_DIGIT.test(key) || NAMED_KEYS.has(key) || FUNCTION_KEY.test(key)) return true;
  return key === "Plus" || (key.length === 1 && !/[\p{L}\p{N}\s+]/u.test(key));
}

export function parseChord(text: ChordText): Chord | undefined {
  const parts = text.split("+");
  const key = parts.pop();
  if (!key || !isValidKey(key)) return undefined;
  const chord: Chord = { mod: false, ctrl: false, alt: false, shift: false, key };
  for (const part of parts) {
    if (part === "CmdOrCtrl") chord.mod = true;
    else if (part === "Ctrl") chord.ctrl = true;
    else if (part === "Alt") chord.alt = true;
    else if (part === "Shift") chord.shift = true;
    else return undefined;
  }
  return chord;
}

export function formatChord(chord: Chord): ChordText {
  const shift = chord.shift && !isCharacterKey(chord.key);
  return [
    chord.mod && "CmdOrCtrl",
    chord.ctrl && "Ctrl",
    chord.alt && "Alt",
    shift && "Shift",
    chord.key,
  ]
    .filter(Boolean)
    .join("+");
}

/** The same shortcut written one way, so that two texts can be compared. */
export function normalizeChord(text: ChordText): ChordText | undefined {
  const chord = parseChord(text);
  return chord && formatChord(chord);
}

function physicalKey(e: KeyboardEvent): string | undefined {
  return /^Key([A-Z])$/.exec(e.code)?.[1] ?? /^Digit(\d)$/.exec(e.code)?.[1];
}

function codeCharacter(e: KeyboardEvent): string | undefined {
  const pair = CODE_CHARACTERS[e.code];
  return pair && characterKey(pair[e.shiftKey ? 1 : 0]);
}

/** What the pressed key's character says, for events without a known key position. */
function typedKey(e: KeyboardEvent): string | undefined {
  if (e.key === " ") return "Space";
  if (NAMED_KEYS.has(e.key) || FUNCTION_KEY.test(e.key)) return e.key;
  if (e.key.length !== 1) return undefined;
  return /[a-z0-9]/i.test(e.key) ? e.key.toUpperCase() : characterKey(e.key);
}

/**
 * The keys a press can stand for. Letters and digits go by their place on the
 * keyboard, so Ctrl+Z also works with a Russian layout; punctuation matches
 * both the typed character and the US character of that place.
 */
function pressedKeys(e: KeyboardEvent): string[] {
  const physical = physicalKey(e);
  if (physical) return [physical];
  return [typedKey(e), codeCharacter(e)].filter((k): k is string => !!k);
}

export function chordMatches(chord: Chord, e: KeyboardEvent): boolean {
  const ctrlOrMeta = e.ctrlKey || e.metaKey;
  if (chord.mod ? !ctrlOrMeta : chord.ctrl ? !e.ctrlKey : ctrlOrMeta) return false;
  if (chord.mod && chord.ctrl && !e.ctrlKey) return false;
  if (chord.alt !== e.altKey) return false;
  if (!isCharacterKey(chord.key) && chord.shift !== e.shiftKey) return false;
  return pressedKeys(e).includes(chord.key);
}

const MODIFIER_KEYS = new Set(["Control", "Meta", "Alt", "Shift", "AltGraph", "CapsLock"]);

/** The shortcut a key press makes, for recording a new binding; none for a lone modifier. */
export function chordFromEvent(e: KeyboardEvent, mac: boolean): ChordText | undefined {
  if (MODIFIER_KEYS.has(e.key)) return undefined;
  const key = physicalKey(e) ?? codeCharacter(e) ?? typedKey(e);
  if (!key) return undefined;
  return formatChord({
    mod: mac ? e.metaKey : e.ctrlKey,
    ctrl: mac && e.ctrlKey,
    alt: e.altKey,
    shift: e.shiftKey,
    key,
  });
}

const KEY_LABELS: Record<string, string> = {
  Plus: "+",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  Escape: "Esc",
  Delete: "Del",
  ContextMenu: "Menu",
};

/** A shortcut as people read it: "Ctrl+Shift+Z", or "⌘+Shift+Z" on a Mac. */
export function chordLabel(text: ChordText, mac: boolean): string {
  const chord = parseChord(text);
  if (!chord) return text;
  return [
    chord.mod && (mac ? "⌘" : "Ctrl"),
    chord.ctrl && (mac ? "⌃" : "Ctrl"),
    chord.alt && (mac ? "⌥" : "Alt"),
    chord.shift && !isCharacterKey(chord.key) && "Shift",
    KEY_LABELS[chord.key] ?? chord.key,
  ]
    .filter(Boolean)
    .join("+");
}

/** Macs show ⌘ ⌥ ⌃ and use ⌘ where other systems use Ctrl. */
export function isMacPlatform(): boolean {
  return typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
}
