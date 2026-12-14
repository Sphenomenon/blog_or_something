import { notFound } from "next/navigation";
import { posts } from "../../../src/data/posts.js";
import { ArticleView } from "../../../src/views/ArticleView.jsx";
import { getRouteMetadata } from "../../../src/lib/route-metadata.js";

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  return getRouteMetadata(`/posts/${(await params).slug}`);
}

export default async function PostPage({ params }) {
  const { slug } = await params;
  const post = posts.find((item) => item.slug === slug);
  if (!post) notFound();
  return <ArticleView post={post} />;
}
