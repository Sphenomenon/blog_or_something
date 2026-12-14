import { postSummaries } from "../../../src/data/posts.js";
import { getRouteMetadata } from "../../../src/lib/route-metadata.js";
import { TravelSection } from "../../../src/views/TravelSection.jsx";

export const metadata = getRouteMetadata("/sections/travel");

export default function TravelPage() {
  return <TravelSection posts={postSummaries.filter((post) => post.section === "travel")} />;
}
