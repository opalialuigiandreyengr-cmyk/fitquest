import type { Tally, Worn } from "./badges";
import type { BossLog } from "./boss";
import type { Fasting } from "./fasting";
import type { Feats } from "./feats";
import type { Food, RecentFood } from "./foods";
import type { Look } from "./look";
import type { Measured } from "./measure";
import type { Progress } from "./game";
import type { Profile } from "./profile";
import type { Reminders } from "./reminders";
import type { Shop } from "./shop";
import type { Story } from "./story";
import type { Streak } from "./streak";
import type { Targets } from "./targets";

/** The document at users/{uid}. */
export type Hero = {
  profile: Profile;
  targets: Targets;
  progress: Progress;
  /** Missing until the first change after streaks arrived. Read it through lib/streak.ts. */
  streak?: Streak;
  startWeightKg: number;
  startedOn: string;
  /** Where the way to the goal began, once a new goal turned the other way. Otherwise startWeightKg. */
  goalFromKg?: number;
  /** Foods the owner added, and starter foods whose numbers they corrected. */
  foods?: Food[];
  favoriteFoods?: string[];
  recentFoods?: RecentFood[];
  /** Missing until the first workout after records arrived. */
  feats?: Feats;
  /** Body sizes in cm, oldest first. Missing until the first one. */
  measured?: Measured[];
  /** The fasting timer. Missing until the first one. */
  fasting?: Fasting;
  /** What to send to the phone. Missing until first turned on. The phones themselves are in private/push. */
  reminders?: Reminders;
  /** Missing until something is bought or added in the shop. */
  shop?: Shop;
  /** Missing until the first change after bosses arrived. Read it through lib/boss.ts. */
  boss?: BossLog;
  /** Counts for the badges. Missing until the app next opens, for heroes from before them. */
  tally?: Tally;
  badges?: Worn;
  /** Chapters finished. Missing until the first one. */
  story?: Story;
  /** How the hero is drawn and the app's colours. Missing until something is chosen. */
  look?: Look;
};
