"use client";

import { useGear } from "@/components/session";
import { AURAS, BLADES } from "@/lib/shop";
import type { BossId } from "@/lib/boss";
import type { MonsterId } from "@/lib/workout";
import { Living } from "./living";
import light from "./pictures/blade-light.webp";
import kampilan from "./pictures/blade-kampilan.webp";
import kalis from "./pictures/blade-kalis.webp";
import frost from "./pictures/blade-frost.webp";
import moon from "./pictures/blade-moon.webp";
import dawn from "./pictures/blade-dawn.webp";
import golem from "./pictures/hall-golem.webp";
import knight from "./pictures/hall-knight.webp";
import toad from "./pictures/hall-toad.webp";
import wisp from "./pictures/hall-wisp.webp";
import wolfHall from "./pictures/hall-wolf.webp";
import hunter from "./pictures/hunter.webp";
import her from "./pictures/her-hunter.webp";
import herWanderer from "./pictures/her-hunter-wanderer.webp";
import herWolf from "./pictures/her-hunter-wolf.webp";
import herEclipse from "./pictures/her-hunter-eclipse.webp";
import herSun from "./pictures/her-hunter-sun.webp";
import wanderer from "./pictures/hunter-wanderer.webp";
import wolf from "./pictures/hunter-wolf.webp";
import eclipse from "./pictures/hunter-eclipse.webp";
import sun from "./pictures/hunter-sun.webp";

const HALLS: Record<MonsterId | BossId, string> = { golem: golem.src, wolf: wolfHall.src, knight: knight.src, wisp: wisp.src, dragon: wisp.src, moth: wolfHall.src, toad: toad.src, tortoise: golem.src };

/** The guardian's hall: torches that flicker, mist on the floor, and rays from the gate at the far end. */
export function Dungeon({ id, className = "" }: { id: MonsterId | BossId; className?: string }) {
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

/** Each blade by itself, where the hand holds it. */
export const BLADE_PICTURES: Record<string, string> = { light: light.src, kampilan: kampilan.src, kalis: kalis.src, frost: frost.src, moon: moon.src, dawn: dawn.src };
const DRESSED = {
  man: { coat: hunter.src, wanderer: wanderer.src, wolf: wolf.src, eclipse: eclipse.src, sun: sun.src },
  woman: { coat: her.src, wanderer: herWanderer.src, wolf: herWolf.src, eclipse: herEclipse.src, sun: herSun.src },
};

/** The hero from behind, facing the guardian, in the outfit and with the blade they wear. */
export function HunterBack({ look, className = "" }: { /** Shows this instead of what is worn. */ look?: Parameters<typeof useGear>[0]; className?: string }) {
  const { aura, blade, outfit, body } = useGear(look);
  const tone = aura ? AURAS[aura].glow : blade && BLADES[blade].glow;
  return (
    <div aria-hidden className={`relative ${className}`}>
      <Living src={DRESSED[body][outfit ?? "coat"]} under={BLADE_PICTURES[blade ?? "light"]} motion="hunter" />
      <i className={`glow-spot blade-light ${aura && !blade ? "blade-aura" : ""}`} data-blade={blade ?? undefined} style={tone ? ({ "--tone": tone } as React.CSSProperties) : undefined} />
    </div>
  );
}
