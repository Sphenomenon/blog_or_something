"use client";

import React, { useState } from "react";
import { ArticleMediaFigure, ArticleMediaGallery, ArticleMediaLightbox } from "../../../../src/components/ArticleMedia.jsx";
import { MusicEasterEgg } from "../../../../src/components/MusicEasterEgg.jsx";

const local = (source, mode, alt, caption, line, focal = null) => ({
  source, sourceType: "local", mode, alt, caption, line, focal,
  articleSource: "scripts/fixtures/article-images/markdown/valid.md"
});
const remote = {
  source: "https://article-media.invalid/intercepted/lightbox-remote.jpg", sourceType: "remote", mode: "wide",
  alt: "Remote exact alternative", caption: null, line: 18, focal: null,
  articleSource: "scripts/fixtures/article-images/markdown/valid.md"
};
const gallery = {
  images: [
    local("/images/uploads/fixture/alpha.png", "gallery", "Gallery alpha alternative", "Gallery alpha caption", 21),
    local("/images/uploads/fixture/exif-rotated.jpg", "gallery", "Gallery rotated alternative", null, 22),
    local("/images/uploads/fixture/portrait.webp", "gallery", "Gallery portrait alternative", "Gallery portrait caption", 23)
  ]
};

function ArticleHarness({ ownerKey }) {
  return <ArticleMediaLightbox ownerKey={ownerKey}>
    <article className="prose" data-testid="article-card">
      <h1>Article lightbox verification</h1>
      <div style={{ height: "720px" }} aria-hidden="true" />
      <ArticleMediaFigure image={local("/images/uploads/fixture/oversized-2400.jpg", "standard", "Standalone exact alternative", "Standalone authored caption", 7)} mediaOrder={1} />
      <ArticleMediaFigure image={remote} mediaOrder={2} />
      <ArticleMediaGallery block={gallery} galleryOrder={1} mediaStartOrder={3} articleSource="scripts/fixtures/article-images/markdown/valid.md" />
      <div style={{ height: "1000px" }} aria-hidden="true" />
    </article>
  </ArticleMediaLightbox>;
}

export default function Harness() {
  const [route, setRoute] = useState("article-a");
  return <main className="app-shell">
    <button type="button" data-testid="route-toggle" onClick={() => setRoute((value) => value === "other" ? "article-b" : "other")}>Change route</button>
    {route === "other" ? <section data-testid="other-route" style={{ minHeight: "4000px" }}><h1>Other route</h1></section> : <ArticleHarness ownerKey={route} />}
    <MusicEasterEgg variant="mini" isHomeReady />
  </main>;
}
