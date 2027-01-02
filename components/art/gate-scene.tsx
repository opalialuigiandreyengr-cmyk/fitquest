import { Embers } from "./embers";
import { HunterBack } from "./dungeon";
import title from "./pictures/title.webp";

/** Sign-in scene: the hero on the road to a great gate, under the moon. */
export function GateScene({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`title-scene ${className}`}>
      <img src={title.src} alt="" draggable={false} />
      <i className="title-light" />
      <Embers count={26} className="absolute inset-0 size-full" />
      <HunterBack className="title-hunter" />
    </div>
  );
}
