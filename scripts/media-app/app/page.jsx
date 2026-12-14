import Link from "next/link";

export default function MediaTests() {
  return (
    <main>
      <Link href="/__verify__/article-images">Article images</Link>
      <Link href="/layout">Layout</Link>
      <Link href="/lightbox">Lightbox</Link>
    </main>
  );
}
