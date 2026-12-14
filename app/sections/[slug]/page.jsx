import { notFound } from "next/navigation";
import { sections, getSectionBySlug } from "../../../src/data/sections.js";
import { postSummaries } from "../../../src/data/posts.js";
import { getRouteMetadata } from "../../../src/lib/route-metadata.js";
import { SectionView } from "../../../src/views/SectionView.jsx";

export const dynamicParams = false;

export function generateStaticParams() {
  return sections.filter(({ slug }) => slug !== "travel").map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  return getRouteMetadata(`/sections/${(await params).slug}`);
}

export default async function SectionPage({ params }) {
  const { slug } = await params;
  if (!getSectionBySlug(slug)) notFound();
  return <SectionView sectionSlug={slug} posts={postSummaries.filter((post) => post.section === slug)} />;
}
