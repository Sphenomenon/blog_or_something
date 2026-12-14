import article from "../../../../article.json";
import Link from "next/link";
import { ArticleView } from "../../../../../../src/views/ArticleView.jsx";

export default function VerificationArticle() {
  const post = {
    id: "VERIFY-ARTICLE-MEDIA", slug: "__verify__-article-images", title: article.title,
    excerpt: "Controlled article media verification fixture.", category: "Verification",
    date: "2026-07-17", reading: "fixture", status: "Verification", section: "travel", provinces: [], visited: [],
    sections: ["正文"], tags: ["article-media", "verification"],
    content: `## Images\n\n${article.content}`
  };
  return (
    <div data-testid="article-media-verification-route" data-fixture-marker={article.marker}>
      <Link href="/about" data-testid="article-media-verification-exit">Exit verification article</Link>
      <ArticleView post={post} verificationOnly />
    </div>
  );
}
