import type { Place, Who } from "@/lib/story";
import type { Profile } from "@/lib/profile";
import { HeroFace } from "./hunter-portrait";
import { Living, type Motion } from "./living";
import { guardianPicture } from "./monsters";
import golemHall from "./pictures/hall-golem.webp";
import kingHall from "./pictures/hall-king.webp";
import knightHall from "./pictures/hall-knight.webp";
import king from "./pictures/king.webp";
import owl from "./pictures/owl.webp";
import dawn from "./pictures/place-dawn.webp";
import forest from "./pictures/place-forest.webp";
import pass from "./pictures/place-pass.webp";
import river from "./pictures/place-river.webp";
import village from "./pictures/place-village.webp";
import tala from "./pictures/tala.webp";

const PLACES: Record<Place, string> = { village: village.src, forest: forest.src, river: river.src, pass: pass.src, dawn: dawn.src, golem: golemHall.src, knight: knightHall.src, king: kingHall.src };
export const placePicture = (place: Place) => PLACES[place];

/** Whoever is talking, drawn large. They breathe and sway like everyone else in the app. */
export function Actor({ who, path }: { who: Exclude<Who, "">; path: Profile["path"] }) {
  if (who === "hero") return <HeroFace path={path} />;
  const src = { tala: tala.src, king: king.src, owl: owl.src }[who as string] ?? guardianPicture(who as Parameters<typeof guardianPicture>[0]);
  return <Living src={src} motion={who as Motion} />;
}
