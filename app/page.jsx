import { HomeView } from "../src/views/HomeView.jsx";
import { postSummaries } from "../src/data/posts.js";

export default function HomePage() {
  return <HomeView posts={postSummaries} />;
}
