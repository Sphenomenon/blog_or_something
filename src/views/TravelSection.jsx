"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { getSectionBySlug } from "../data/sections.js";
import TravelHero from "../components/TravelHero.jsx";

function FilteredTravel({ posts, section }) {
  const name = useSearchParams().get("province");
  const active = posts.some((post) => post.provinces.includes(name) || post.visited.includes(name));
  return <TravelHero section={section} posts={posts} province={active ? name : ""} />;
}

export function TravelSection({ posts }) {
  const section = getSectionBySlug("travel");
  return (
    <section className="travel" data-testid="section-view-travel" aria-labelledby="section-title-travel">
      <Suspense fallback={<TravelHero section={section} posts={posts} province="" />}>
        <FilteredTravel posts={posts} section={section} />
      </Suspense>
    </section>
  );
}
