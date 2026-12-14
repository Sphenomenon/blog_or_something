"use client";

import { useEffect } from "react";
import Link from "next/link";
import { SharedText } from "../components/SharedText.jsx";
import { ArchiveCard } from "../components/ArchiveCard.jsx";
import { GreetingGate } from "../components/GreetingGate.jsx";
import { useHomeState } from "../components/SiteShell.jsx";
import { getSectionBySlug } from "../data/sections.js";
import { site } from "../data/yaml-loader.js";

const statusNames = { All: "全部", Published: "已发布", Draft: "草稿", Sealed: "封存" };

function HomeFooter({ onReplayGreeting }) {
  useEffect(() => {
    if (document.querySelector("script[data-vercount-script]")) return;
    const script = document.createElement("script");
    script.src = "https://events.vercount.one/js";
    script.defer = true;
    script.dataset.vercountScript = "true";
    document.body.appendChild(script);
  }, []);

  return (
    <footer className="home-footer">
      <button type="button" data-testid="greeting-replay" onClick={onReplayGreeting}>重看序章</button>
      <span data-testid="home-visit-counter">访问 <span id="vercount_value_page_pv" data-testid="home-visit-counter-value" /></span>
    </footer>
  );
}

export function HomeView({ posts }) {
  const { greeting, dismissGreeting, replayGreeting, query, statusFilter, setStatusFilter, tagFilter, setTagFilter } = useHomeState();
  if (greeting) return <GreetingGate onEnterHome={dismissGreeting} />;
  const search = query.trim().toLowerCase();
  const latestPost = posts.find((post) => post.status.toLowerCase() === "published");
  const tags = [...new Set(posts.flatMap((post) => post.tags))];
  const filteredPosts = posts.filter((post) => {
    const section = getSectionBySlug(post.section);
    const fields = [post.id, post.title, post.excerpt, section.label, section.shortLabel, post.section, ...post.tags];
    return (!search || fields.join(" ").toLowerCase().includes(search))
      && (statusFilter === "All" || post.status.toLowerCase() === statusFilter.toLowerCase())
      && (tagFilter === "All" || post.tags.includes(tagFilter));
  });

  return (
    <div className="home-grid">
      <header className="home-intro">
        <h1 data-testid="home-hero-title"><SharedText>{site.home_hero_title}</SharedText></h1>
        {latestPost && <Link className="home-latest" data-testid="home-latest-post" prefetch={false} href={`/posts/${latestPost.slug}`}>
          <small>最近发布</small>
          <SharedText>{latestPost.title}</SharedText>
        </Link>}
      </header>
      <section id="home-archive-index" className="archive-column" data-testid="home-archive-index" aria-label="首页索引">
        <div className="filter-bar">
          <div className="filter-group" role="group" aria-label="文章状态">
            {Object.entries(statusNames).map(([key, label]) => (
              <button key={key} aria-pressed={statusFilter === key} onClick={() => setStatusFilter(key)} type="button">{label}</button>
            ))}
          </div>
          <select aria-label="文章标签" value={tagFilter} onChange={(event) => setTagFilter(event.target.value)}>
            <option value="All">全部标签</option>
            {tags.map((tag) => <option key={tag}>{tag}</option>)}
          </select>
        </div>
        <ol className="archive-list">
          {filteredPosts.map((post) => <li key={post.id}><ArchiveCard post={post} /></li>)}
        </ol>
        {filteredPosts.length === 0 && <p role="status">没有找到符合条件的文章。</p>}
      </section>
      <HomeFooter onReplayGreeting={replayGreeting} />
    </div>
  );
}
