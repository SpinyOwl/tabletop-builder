/** Pattern ids used as `fill="url(#…)"` by the pasteboard and the bleed. */
export const MAT_FILL = "ttb-mat";
export const HATCH_FILL = "ttb-bleed-hatch";

/** Smallest zoom (screen px per mm) at which the 1 mm grid is drawn. */
const FINE_GRID_ZOOM = 5;
const HATCH_GAP_PX = 6;

/**
 * Cutting-mat patterns in mm, anchored at the card's top-left corner so the
 * grid lines up with its edges: a 10 mm grid always, a 1 mm grid when zoomed
 * in, and a diagonal hatch for the bleed. `px` is one screen pixel in mm.
 */
export function MatDefs({ px }: { px: number }) {
  const fine = 1 / px >= FINE_GRID_ZOOM;
  const gap = HATCH_GAP_PX * px;
  return (
    <>
      {fine && (
        <pattern id="ttb-mat-fine" width={1} height={1} patternUnits="userSpaceOnUse">
          <path className="mat-grid" d="M1 0H0V1" strokeWidth={px} />
        </pattern>
      )}
      <pattern id={MAT_FILL} width={10} height={10} patternUnits="userSpaceOnUse">
        <rect className="mat" width={10} height={10} />
        {fine && <rect width={10} height={10} fill="url(#ttb-mat-fine)" />}
        <path className="mat-grid-major" d="M10 0H0V10" strokeWidth={px} />
      </pattern>
      <pattern
        id={HATCH_FILL}
        width={gap}
        height={gap}
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <path className="bleed-hatch" d={`M0 0V${gap}`} strokeWidth={px} />
      </pattern>
    </>
  );
}
