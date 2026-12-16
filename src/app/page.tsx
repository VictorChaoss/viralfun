"use client";

import React, { useState } from "react";
import { HeroLaunchpad } from "@/components/HeroLaunchpad";
import { DiscoveryFeed } from "@/components/DiscoveryFeed";
import { MainCoinSection } from "@/components/MainCoinSection";
import { ShowcaseSections } from "@/components/ShowcaseSections";

export default function HomePage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div>
      <HeroLaunchpad onTokenCreated={() => setRefreshKey((k) => k + 1)} />
      <DiscoveryFeed refreshKey={refreshKey} />
      <MainCoinSection />
      <ShowcaseSections />
    </div>
  );
}
