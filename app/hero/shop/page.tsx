"use client";

import { SubScreen } from "@/components/screen";
import { useSession } from "@/components/session";
import { RewardsShop } from "@/components/rewards-shop";

export default function ShopPage() {
  const session = useSession();
  if (session.status !== "ready") return null;
  return (
    <SubScreen title="Rewards shop" back="/hero" backLabel="Back to hero">
      <RewardsShop hero={session.hero} />
    </SubScreen>
  );
}
