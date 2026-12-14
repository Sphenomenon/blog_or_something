"use client";

import React from "react";
import { ArticleMediaFigure, ArticleMediaGallery } from "../../../../src/components/ArticleMedia.jsx";

const local = (source, mode, alt, caption, line, focal = null) => ({
  source, sourceType: "local", mode, alt, caption, line, focal,
  articleSource: "scripts/fixtures/article-images/markdown/valid.md"
});
const remote = {
  source: "https://article-media.invalid/intercepted/remote-landscape.jpg", sourceType: "remote", mode: "standard",
  alt: "Intercepted remote landscape", caption: "Remote verification source", line: 17,
  focal: null, articleSource: "scripts/fixtures/article-images/markdown/valid.md"
};
const gallery = {
  images: [
    local("/images/uploads/fixture/alpha.png", "gallery", "Alpha gallery fixture", "A long archival caption that must wrap safely inside the equal gallery column without escaping its restrained figure frame or relying on hover disclosure.", 20),
    local("/images/uploads/fixture/exif-rotated.jpg", "gallery", "Rotated gallery fixture", null, 21),
    local("/images/uploads/fixture/small-320.jpg", "gallery", "Small gallery fixture", "Small source caption", 25),
    local("/images/uploads/fixture/portrait.webp", "gallery", "Portrait gallery fixture", null, 29)
  ]
};

export default function Harness() {
  return <main className="app-shell">
    <section className="article-layout" data-testid="layout-shell">
      <aside className="rail rail-left" aria-label="Verification rail"><h4>LAYOUT</h4><p>Scoped media geometry</p></aside>
      <article className="prose" data-testid="article-card">
        <header className="article-hero"><p className="hero-code">VERIFY / ARTICLE MEDIA</p><h1>Calm media geometry</h1></header>
        <p data-testid="prose-reference">A restrained prose line establishes the ordinary content bounds used by standard media.</p>
        <ArticleMediaFigure image={local("/images/uploads/fixture/landscape-large.jpg", "standard", "Standard landscape", "Standard natural-ratio caption", 7)} mediaOrder={1} />
        <ArticleMediaFigure image={local("/images/uploads/fixture/landscape-large.jpg", "wide", "Wide landscape", null, 10)} mediaOrder={2} />
        <ArticleMediaFigure image={local("/images/uploads/fixture/oversized-2400.jpg", "panorama", "Panorama focal fixture", "Panorama focal 73 by 31", 14, { x: 73, y: 31 })} mediaOrder={3} />
        <ArticleMediaFigure image={local("/images/uploads/fixture/portrait.webp", "standard", "Tall portrait fixture", "Portrait contained without clipping", 10)} mediaOrder={4} />
        <ArticleMediaFigure image={remote} mediaOrder={5} />
        <ArticleMediaGallery block={gallery} galleryOrder={1} mediaStartOrder={6} articleSource="scripts/fixtures/article-images/markdown/valid.md" />
      </article>
      <aside className="rail rail-right" aria-label="Verification notes"><h4>NOTES</h4><p>Card-bounded breakout</p></aside>
    </section>
  </main>;
}
