import { useId } from "react";

const INK = "#070a1e", W = 320, PAD = 26;

/** The way someone went, drawn as a trail on a hunter's chart. North is up. It is only the line: no streets, and nothing is sent to a map company. */
export function RouteArt({ points, live, label, height = 220, className = "" }: { points: readonly (readonly number[])[]; live?: boolean; label: string; height?: number; className?: string }) {
  const id = useId();
  const wide = Math.cos(((points[0]?.[0] ?? 14) * Math.PI) / 180);
  const xs = points.map((p) => p[1] * wide), ys = points.map((p) => -p[0]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  // At least about 120 m across, so the first steps don't fill the chart.
  const scale = Math.min((W - PAD * 2) / Math.max(x1 - x0, 0.0011), (height - PAD * 2) / Math.max(y1 - y0, 0.0011));
  const at = (i: number) => [W / 2 + (xs[i] - (x0 + x1) / 2) * scale, height / 2 + (ys[i] - (y0 + y1) / 2) * scale].map((n) => Math.round(n * 10) / 10);
  const line = points.map((_, i) => `${i ? "L" : "M"}${at(i).join(" ")}`).join("");
  const [sx, sy] = points.length ? at(0) : [0, 0], [ex, ey] = points.length ? at(points.length - 1) : [0, 0];
  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} className={className}>
      <defs>
        <pattern id={id} width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#1d3a76" strokeWidth="1" /></pattern>
      </defs>
      <path d={`M0 0H${W}V${height}H0Z`} fill="#0a1738" />
      {/* Hills in two flat tones, the same on every chart. */}
      <path d={`M0 ${height * 0.62}l46-38 30 22 52-52 44 46 36-26 60 54 52-20V${height}H0Z`} fill="#0f2150" />
      <path d={`M0 ${height * 0.86}l60-30 48 18 66-34 58 32 88-22V${height}H0Z`} fill="#132a61" />
      <path d={`M0 0H${W}V${height}H0Z`} fill={`url(#${id})`} />
      <g transform={`translate(${W - 20} 24)`}><path d="M0-14 6 6 0 2-6 6Z" fill="#a9bfe3" stroke={INK} strokeWidth="1.500" strokeLinejoin="round" /><path d="M0-14 6 6 0 2Z" fill="#5f7bb0" /></g>
      {points.length > 0 && (
        <g fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d={line} stroke={INK} strokeWidth="9" />
          <path d={line} stroke="#1c7fe0" strokeWidth="5.500" />
          <path d={line} stroke="#8fe0ff" strokeWidth="2" />
          <path d={`M${sx} ${sy - 9}l9 9-9 9-9-9Z`} fill="#dff5ff" stroke={INK} strokeWidth="2.500" />
          {live
            ? <><circle className="route-ping" cx={ex} cy={ey} r="9" stroke="#ffc348" strokeWidth="2.500" /><circle cx={ex} cy={ey} r="7" fill="#ffc348" stroke={INK} strokeWidth="2.500" /></>
            : points.length > 1 && <g stroke={INK} strokeWidth="2.500"><path d={`M${ex} ${ey}V${ey - 24}`} strokeWidth="6" /><path d={`M${ex} ${ey}V${ey - 24}`} stroke="#fff3cf" strokeWidth="2" /><path d={`M${ex + 1} ${ey - 24}h17l-5 6 5 6h-17Z`} fill="#ffc348" strokeWidth="2" /></g>}
        </g>
      )}
    </svg>
  );
}
