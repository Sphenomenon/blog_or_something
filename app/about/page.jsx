import { AboutView } from "../../src/views/AboutView.jsx";
import { getRouteMetadata } from "../../src/lib/route-metadata.js";

export const metadata = getRouteMetadata("/about");

export default function AboutPage() {
  return <AboutView />;
}
