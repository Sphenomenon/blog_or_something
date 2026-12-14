"use client";

import { useState } from "react";
import { SharedText } from "../components/SharedText.jsx";
import { ArchiveCard } from "../components/ArchiveCard.jsx";
import { FriendLinkCard } from "../components/FriendLinkCard.jsx";
import { friendLinks } from "../data/links.js";
import { getSectionBySlug } from "../data/sections.js";

export function SectionView({ sectionSlug, posts }) {
  const section = getSectionBySlug(sectionSlug);
  const [isExpanded, setIsExpanded] = useState(false);
  const isLinksSection = section.slug === "links";
  const listId = `section-representatives-${section.slug}`;

  return (
    <section className="page-panel page-panel--section" data-testid={`section-view-${section.slug}`}
      aria-labelledby={`section-title-${section.slug}`}>
      <header className="section-hero">
        <h1 id={`section-title-${section.slug}`}><SharedText>{section.label}</SharedText></h1>
        <p><SharedText>{section.subtitle}</SharedText></p>
      </header>
      {isLinksSection ? (
        <section aria-label="友链列表">
          {friendLinks.length === 0 && <p data-testid="section-empty-state">暂无友链。</p>}
          {friendLinks.map((link) => <FriendLinkCard key={link.url} link={link} />)}
        </section>
      ) : (
        <section aria-label="栏目文章列表">
          {posts.length === 0 && <p data-testid="section-empty-state">这里还没有文章。</p>}
          <ol className="archive-list" id={listId} data-testid={listId}>
            {(isExpanded ? posts : posts.slice(0, 3)).map((post) => (
              <li key={post.id}><ArchiveCard post={post} /></li>
            ))}
          </ol>
          {posts.length > 3 && <div className="section-all-posts-cta">
            <button data-testid={`section-all-posts-${section.slug}`} aria-controls={listId}
              aria-expanded={isExpanded} type="button" onClick={() => setIsExpanded(!isExpanded)}>
              {isExpanded ? "收起" : "查看全部文章"}
            </button>
          </div>}
        </section>
      )}
    </section>
  );
}
