import type { MonsterId } from "@/lib/workout";
import golem from "./pictures/golem.webp";
import knight from "./pictures/knight.webp";
import wisp from "./pictures/wisp.webp";
import wolf from "./pictures/wolf.webp";

/** Ten drawings in one picture, shown one after another. */
export const Loop = ({ src }: { src: string }) => <div className="loop"><img src={src} alt="" draggable={false} /></div>;

/** Each picture, and where its light comes from: across, down and size, in hundredths of the picture. */
const MONSTERS: Record<MonsterId, { src: string; lights: [number, number, number][] }> = {
  golem: { src: golem.src, lights: [[41.7, 26.3, 13], [51, 26, 13], [47.5, 50, 34]] },
  wolf: { src: wolf.src, lights: [[37.9, 33.6, 15], [52.9, 33.4, 15]] },
  knight: { src: knight.src, lights: [[43, 32.6, 12], [50.2, 31.9, 12], [46.9, 58.6, 30]] },
  wisp: { src: wisp.src, lights: [[43, 30, 15], [53, 30, 15], [47.3, 49.4, 18]] },
};

/** The gate's guardian. Drawn for this app by scripts/art. Its eyes pulse in the gate's colour (--tone). */
export function Monster({ id, className = "" }: { id: MonsterId; className?: string }) {
  const { src, lights } = MONSTERS[id];
  return (
    <div aria-hidden className={`monster ${className}`}>
      <Loop src={src} />
      {lights.map(([x, y, size]) => <i key={`${x}${y}`} className="glow-spot" style={{ left: `${x}%`, top: `${y}%`, width: `${size}%` }} />)}
    </div>
  );
}
