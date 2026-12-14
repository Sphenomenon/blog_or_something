import { FoodMapView } from "../../src/views/FoodMapView.jsx";
import { getRouteMetadata } from "../../src/lib/route-metadata.js";

export const metadata = getRouteMetadata("/food-map");

export default function FoodMapPage() {
  return <FoodMapView />;
}
