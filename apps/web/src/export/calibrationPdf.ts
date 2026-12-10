import type { PrintProfile } from "@ttb/core";
import { calibrationSheet } from "@ttb/export";
import { pdfBytes } from "./pdf";

/** The two-page duplex test sheet for a profile, as PDF bytes. */
export async function calibrationPdf(profile: PrintProfile): Promise<Uint8Array> {
  const { paper, front, back } = calibrationSheet(profile);
  return pdfBytes([
    { svg: front, paper },
    { svg: back, paper },
  ]);
}
