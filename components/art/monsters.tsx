import type { MonsterId } from "@/lib/workout";
import { Living } from "./living";
import golem from "./pictures/golem.webp";
import knight from "./pictures/knight.webp";
import wisp from "./pictures/wisp.webp";
import wolf from "./pictures/wolf.webp";

/** Each drawing, and where its light comes from: across, down and size, in hundredths of the picture. */
const MONSTERS: Record<MonsterId, { src: string; lights: [number, number, number][] }> = {
  golem: { src: golem.src, lights: [[41.7, 26.3, 13], [51, 26, 13], [47.5, 50, 34]] },
  wolf: { src: wolf.src, lights: [[37.9, 35, 15], [52.9, 35, 15]] },
  knight: { src: knight.src, lights: [[43, 32.6, 12], [50.2, 31.9, 12], [46.9, 58.6, 30]] },
  wisp: { src: wisp.src, lights: [[47.3, 49.4, 18]] },
};

export const guardianPicture = (id: MonsterId) => MONSTERS[id].src;

/** The gate's guardian. Drawn for this app by scripts/art. Its eyes pulse in the gate's colour (--tone). */
export function Monster({ id, className = "" }: { id: MonsterId; className?: string }) {
  const { src, lights } = MONSTERS[id];
  return (
    <div aria-hidden className={`relative ${className}`}>
      <Living src={src} motion={id} fade={0.62} />
      {lights.map(([x, y, size]) => <i key={`${x}${y}`} className="glow-spot" style={{ left: `${x}%`, top: `${y}%`, width: `${size}%` }} />)}
    </div>
  );
}
