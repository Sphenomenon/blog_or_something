import { ArchiveView } from "../../src/views/ArchiveView.jsx";
import { getRouteMetadata } from "../../src/lib/route-metadata.js";
import { postSummaries } from "../../src/data/posts.js";

export const metadata = getRouteMetadata("/archive");

export default function ArchivePage() {
  return <ArchiveView posts={postSummaries} />;
}
