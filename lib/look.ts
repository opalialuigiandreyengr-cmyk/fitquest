import { z } from "zod";
import type { Hero } from "./hero";

/** Which of the two the hero is drawn as. Only a drawing: it never changes a target. */
export const BODIES = { woman: "Woman", man: "Man" } as const;
/** The app's colours, made by scripts/art/themes.cjs. `dot` shows them on the screen where one is picked. */
export const THEMES = {
  blue: { label: "Hunter blue", dot: ["#4cc3ff", "#15306b"] },
  pink: { label: "Sakura pink", dot: ["#f291cb", "#561746"] },
  violet: { label: "Night violet", dot: ["#b9a5ff", "#33206a"] },
  green: { label: "Forest green", dot: ["#52d3a2", "#0b3d29"] },
} as const;
export type BodyId = keyof typeof BODIES;
export type ThemeId = keyof typeof THEMES;
/** The hero's `look`. What isn't chosen yet follows the profile, or is blue. */
export type Look = { body?: BodyId; theme?: ThemeId };

const keysOf = <T extends object>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
export const lookSchema = z.object({ body: z.enum(keysOf(BODIES)).optional(), theme: z.enum(keysOf(THEMES)).optional() });
export const bodyOf = (hero: Pick<Hero, "look" | "profile">): BodyId => hero.look?.body ?? (hero.profile.sex === "female" ? "woman" : "man");

/** Kept on the phone too, so the app opens in the right colours. Starts with PHONE_KEY, written out because the server loads this file. */
export const THEME_KEY = "fitquest:theme";
export function showTheme(theme: ThemeId = "blue") {
  const page = document.documentElement;
  if (theme === "blue") delete page.dataset.theme;
  else page.dataset.theme = theme;
  try {
    if (theme === "blue") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {} // It still shows, until the app closes.
}
