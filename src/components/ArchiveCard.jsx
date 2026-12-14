import Link from "next/link";
import { SharedText } from "./SharedText.jsx";

export function ArchiveCard({ post }) {
  return (
    <article className="archive-card">
      <Link prefetch={false} className="card-hit" data-testid={`archive-card-${post.id}`} href={`/posts/${post.slug}`}>
        <time dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
        <div>
          <h3><SharedText>{post.title}</SharedText></h3>
          <p className="excerpt"><SharedText>{post.excerpt}</SharedText></p>
        </div>
      </Link>
    </article>
  );
}
