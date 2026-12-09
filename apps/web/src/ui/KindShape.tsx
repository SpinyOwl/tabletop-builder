/** Proportional outline of a component, used until real thumbnails arrive. */
export function KindShape({
  width,
  height,
  radius = 0,
}: {
  width: number;
  height: number;
  radius?: number;
}) {
  const max = Math.max(width, height);
  const w = (width / max) * 48;
  const h = (height / max) * 48;
  const r = (radius / max) * 48;
  return (
    <svg className="kind-shape" viewBox="0 0 52 52" width="52" height="52" aria-hidden>
      <rect x={(52 - w) / 2} y={(52 - h) / 2} width={w} height={h} rx={r} />
    </svg>
  );
}
