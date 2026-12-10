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
