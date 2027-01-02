import type { MonsterId } from "@/lib/workout";
import { Living } from "./living";
import golem from "./pictures/hall-golem.webp";
import knight from "./pictures/hall-knight.webp";
import wisp from "./pictures/hall-wisp.webp";
import wolf from "./pictures/hall-wolf.webp";
import hunter from "./pictures/hunter.webp";

const HALLS: Record<MonsterId, string> = { golem: golem.src, wolf: wolf.src, knight: knight.src, wisp: wisp.src };

/** The guardian's hall: torches that flicker, mist on the floor, and rays from the gate at the far end. */
export function Dungeon({ id, className = "" }: { id: MonsterId; className?: string }) {
  return (
    <div aria-hidden className={`overflow-hidden ${className}`}>
      <div className="hall">
        <img src={HALLS[id]} alt="" draggable={false} />
        <i className="hall-rays" />
        <i className="torch" style={{ left: "20.5%" }} />
        <i className="torch" style={{ left: "79.5%", animationDelay: "-0.7s" }} />
        <i className="hall-mist" />
      </div>
    </div>
  );
}

/** The hero from behind, facing the guardian, with a blade of light. */
export function HunterBack({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`relative ${className}`}>
      <Living src={hunter.src} motion="hunter" />
      <i className="glow-spot blade-light" />
    </div>
  );
}
