import type { Box } from "./placement";

const PAD = 6;

interface Props {
  /** The highlighted area; none dims the whole window. */
  box: Box | null;
  /** Lets clicks reach the highlighted element (a "try it" step). */
  passThrough: boolean;
}

/** Dims the window around the highlighted element and blocks clicks outside it. */
export function TourBackdrop({ box, passThrough }: Props) {
  if (!box) return <div className="tour-shade" style={{ inset: 0 }} />;
  const hole = {
    left: box.left - PAD,
    top: box.top - PAD,
    right: box.left + box.width + PAD,
    bottom: box.top + box.height + PAD,
  };
  return (
    <>
      <div className="tour-shade" style={{ left: 0, top: 0, right: 0, height: hole.top }} />
      <div className="tour-shade" style={{ left: 0, top: hole.bottom, right: 0, bottom: 0 }} />
      <div
        className="tour-shade"
        style={{ left: 0, top: hole.top, width: hole.left, height: hole.bottom - hole.top }}
      />
      <div
        className="tour-shade"
        style={{ left: hole.right, top: hole.top, right: 0, height: hole.bottom - hole.top }}
      />
      <div
        className={passThrough ? "tour-ring" : "tour-ring blocking"}
        style={{
          left: hole.left,
          top: hole.top,
          width: hole.right - hole.left,
          height: hole.bottom - hole.top,
        }}
      />
    </>
  );
}
