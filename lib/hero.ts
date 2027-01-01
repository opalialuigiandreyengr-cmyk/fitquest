import type { Food } from "./foods";
import type { Progress } from "./game";
import type { Profile } from "./profile";
import type { Targets } from "./targets";

/** The document at users/{uid}. */
export type Hero = {
  profile: Profile;
  targets: Targets;
  progress: Progress;
  startWeightKg: number;
  startedOn: string;
  /** Foods the owner added, and starter foods whose numbers they corrected. */
  foods?: Food[];
};
