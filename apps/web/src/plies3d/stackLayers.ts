import { plyStack, type Template } from "@ttb/core";

/** One sheet of a 3D stack: which layer to draw alone (none = the whole face) and its height. */
export interface StackSheet {
  key: string;
  name: string;
  ply?: string | undefined;
  /** Height of the sheet's top above the table, in mm (thicknesses added bottom-up). */
  top: number;
  thickness: number;
}

const PLAIN_THICKNESS = 0.3;

/** The sheets of a template bottom first; an unlayered template is one paper sheet. */
export function stackSheets(template: Template): StackSheet[] {
  const stack = plyStack(template);
  if (!stack.length)
    return [{ key: "face", name: template.name, top: PLAIN_THICKNESS, thickness: PLAIN_THICKNESS }];
  let top = 0;
  return stack.map(({ ply }) => {
    top += ply.thickness;
    return { key: ply.id, name: ply.name, ply: ply.id, top, thickness: ply.thickness };
  });
}

/** Screen pixels per mm of height: thin sheets need exaggerating to be seen apart. */
export const DEPTH_PX_PER_MM = 6;

/** A sheet's lift in px: its height, plus `spread` px per sheet below it (the «Разнос» slider). */
export function sheetLift(sheet: StackSheet, index: number, spread: number): number {
  return sheet.top * DEPTH_PX_PER_MM + index * spread;
}

/** How the stack is turned: tipped back by `x`, spun by `y` degrees. */
export interface Tilt {
  x: number;
  y: number;
}

export const DEFAULT_TILT: Tilt = { x: 55, y: -25 };
