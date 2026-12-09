/**
 * Built-in icon set: single-colour paths on a 24 × 24 grid. They render as
 * vector paths in the text colour, so they stay sharp in PDF and follow
 * the text fill. Any code here works as :code: without uploading anything.
 */
export interface BuiltinIcon {
  code: string;
  label: string;
  d: string;
}

export const BUILTIN_ICONS: readonly BuiltinIcon[] = [
  {
    code: "fire",
    label: "Fire",
    d: "M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-4-1-6 1-9.5z",
  },
  { code: "water", label: "Water", d: "M12 2.5S5 10.5 5 15a7 7 0 0 0 14 0c0-4.5-7-12.5-7-12.5z" },
  { code: "earth", label: "Earth", d: "M2 20l6.5-11 4 6 3-4.5L22 20z" },
  {
    code: "air",
    label: "Air",
    d: "M3 8h11a3 3 0 1 0-3-3h2a1 1 0 1 1 1 1H3zm0 4h15a3 3 0 1 1-3 3h2a1 1 0 1 0 1-1H3zm0 4h7v2H3z",
  },
  { code: "bolt", label: "Lightning", d: "M13.5 2L4 14h6.5L9 22l11-13h-7z" },
  {
    code: "sword",
    label: "Sword",
    d: "M19 2h3v3L11 16l2 2-1.5 1.5-2-2L7 20l1 1-1.5 1.5L2 18l1.5-1.5 1 1 2.5-2.5-2-2L6.5 11l2 2z",
  },
  { code: "shield", label: "Shield", d: "M12 2l8 3v6c0 5.5-3.5 9.5-8 11-4.5-1.5-8-5.5-8-11V5z" },
  {
    code: "heart",
    label: "Heart",
    d: "M12 21s-9-5.6-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.4-9 12-9 12z",
  },
  {
    code: "star",
    label: "Star",
    d: "M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.8l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6z",
  },
  {
    code: "coin",
    label: "Coin",
    d: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm-1 3v8h2V8z",
  },
  {
    code: "gem",
    label: "Gem",
    d: "M6 3h12l4 6-10 13L2 9zm1.2 2L5 8.5h4L10 5zm6.8 0l1 3.5h4L16.8 5zM5.3 10.5l5.2 7-2-7zm5.3 0L12 16l1.4-5.5zm4.9 0l-2 7 5.2-7z",
  },
  {
    code: "skull",
    label: "Skull",
    d: "M12 2a9 9 0 0 0-9 9c0 3 1.5 5 3 6v3h3v-2h2v2h2v-2h2v2h3v-3c1.5-1 3-3 3-6a9 9 0 0 0-9-9zm-3.5 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z",
  },
  {
    code: "clock",
    label: "Time",
    d: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM11 7v6l5 3 1-1.7-4-2.3V7z",
  },
  {
    code: "eye",
    label: "Vision",
    d: "M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  },
  {
    code: "card",
    label: "Card",
    d: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 2v16h10V4z",
  },
  {
    code: "die",
    label: "Die",
    d: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm2.5 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm9 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm-4.5-4.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  },
  {
    code: "move",
    label: "Move",
    d: "M12 2l4 4h-3v5h5V8l4 4-4 4v-3h-5v5h3l-4 4-4-4h3v-5H6v3l-4-4 4-4v3h5V6H8z",
  },
  { code: "plus", label: "Plus", d: "M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" },
];

export const BUILTIN_ICON_MAP: ReadonlyMap<string, BuiltinIcon> = new Map(
  BUILTIN_ICONS.map((i) => [i.code, i]),
);
