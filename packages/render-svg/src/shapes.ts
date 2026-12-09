import { num } from "./el";

/** Gear outline centred at (r, r): trapezoid teeth between innerR and outerR. */
export function gearPath(teeth: number, outerR: number, innerR: number): string {
  const c = outerR;
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  const at = (r: number, a: number) => `${num(c + r * Math.cos(a))} ${num(c + r * Math.sin(a))}`;
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2;
    pts.push(at(innerR, a), at(innerR, a + step * 0.2), at(outerR, a + step * 0.32));
    pts.push(at(outerR, a + step * 0.58), at(innerR, a + step * 0.7));
  }
  return `M${pts.join("L")}Z`;
}

/** Centre of hex cell (col, row) in a pointy-top grid with cell width `w`. */
export function hexCenter(col: number, row: number, w: number): { x: number; y: number } {
  const r = w / Math.sqrt(3);
  return { x: w / 2 + col * w + (row % 2 ? w / 2 : 0), y: r + row * r * 1.5 };
}

export function hexPath(cx: number, cy: number, w: number): string {
  const r = w / Math.sqrt(3);
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    pts.push(`${num(cx + r * Math.cos(a))} ${num(cy + r * Math.sin(a))}`);
  }
  return `M${pts.join("L")}Z`;
}
