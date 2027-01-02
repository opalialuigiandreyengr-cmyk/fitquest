import type { Feats } from "./feats";
import type { Food, RecentFood } from "./foods";
import type { Progress } from "./game";
import type { Profile } from "./profile";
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
  /** Foods the owner added, and starter foods whose numbers they corrected. */
  foods?: Food[];
  favoriteFoods?: string[];
  recentFoods?: RecentFood[];
  /** Missing until the first workout after records arrived. */
  feats?: Feats;
};
