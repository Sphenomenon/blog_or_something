"use client";

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SharedText } from "./SharedText.jsx";
import { ArticleMediaLightbox } from "./ArticleMedia.jsx";
import { JourneyBackdrop } from "./JourneyBackdrop.jsx";
import { ProvinceBookmark } from "./ProvinceShape.jsx";
import { ArticleEndnote } from "./ArticleTools.jsx";
import { getSectionBySlug } from "../data/sections.js";

const GISCUS_REPO = "Sphenomenon/blog_or_something";
const GISCUS_REPO_ID = "R_kgDOSk91lw";
const GISCUS_CATEGORY = "Announcements";
const GISCUS_CATEGORY_ID = "DIC_kwDOSk91l84C_iQE";
const PILOT_SCROLL_OFFSET = 96;

function getDecodedHashTargetId() {
  if (typeof window === "undefined" || !window.location.hash) {
    return "";
  }

  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return window.location.hash.slice(1);
  }
}

function scrollToPilotHeading(target, behavior) {
  const targetTop = target.getBoundingClientRect().top + window.scrollY - PILOT_SCROLL_OFFSET;

  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior
  });
}

function schedulePilotHashScroll(targetId, onTick) {
  let attempts = 0;
  let intervalId;

  const scrollTarget = () => {
    onTick();

    const target = document.getElementById(targetId);

    if (target) {
      scrollToPilotHeading(target, "auto");
    }

    attempts += 1;

    if (attempts >= 24 && intervalId) {
      window.clearInterval(intervalId);
    }
  };

  const frameId = window.requestAnimationFrame(() => {
    scrollTarget();
    intervalId = window.setInterval(scrollTarget, 120);
  });

  return () => {
    window.cancelAnimationFrame(frameId);

    if (intervalId) {
      window.clearInterval(intervalId);
    }
  };
}

const Giscus = lazy(() => import("@giscus/react"));

function ArticleComments() {
  const container = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setVisible(true);
    }, { rootMargin: "320px" });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="article-comments" aria-label="文章评论">
      <div ref={container} data-testid="article-comments-container">
        {visible && <Suspense fallback={null}>
          <Giscus
            repo={GISCUS_REPO}
            repoId={GISCUS_REPO_ID}
            category={GISCUS_CATEGORY}
            categoryId={GISCUS_CATEGORY_ID}
            mapping="pathname"
            strict="1"
            reactionsEnabled="1"
            emitMetadata="0"
            inputPosition="bottom"
            theme="transparent_dark"
            lang="zh-CN"
            loading="lazy"
          />
        </Suspense>}
      </div>
    </section>
  );
}

function scene(name) {
  return `/images/optimized/scenes/journeys/${name}.avif`;
}

export function ArticleReader({ post, regions, journey, tocSections, previousArticle, nextArticle, verificationOnly, children }) {
  const canonicalSectionLabel = getSectionBySlug(post.section)?.label ?? post.section;
  const isSwjtuReport = post.slug === "swjtu-2026-major-group-forecast";
  const articleClassName = isSwjtuReport ? "prose prose--dense-report prose--swjtu-report" : "prose";
  const layoutClassName = [
    "article-layout",
    regions.length ? "article-layout--travel" : "",
    isSwjtuReport ? "article-layout--swjtu-report" : "",
    verificationOnly ? "article-layout--verification" : ""
  ].filter(Boolean).join(" ");
  const [activeSectionId, setActiveSectionId] = useState(tocSections[0]?.id ?? "section");
  const mobileTocRef = useRef(null);
  const renderedActiveSectionId = activeSectionId;
  const commentsSection = verificationOnly ? null : <ArticleComments key={post.slug} />;

  useEffect(() => {
    if (isSwjtuReport) {
      const hashTargetId = getDecodedHashTargetId();

      if (tocSections.some((section) => section.id === hashTargetId)) {
        setActiveSectionId(hashTargetId);
        return;
      }
    }

    setActiveSectionId(tocSections[0]?.id ?? "section");
  }, [isSwjtuReport, post.id, tocSections]);

  useEffect(() => {
    if (!isSwjtuReport || !window.location.hash) {
      return undefined;
    }

    const targetId = getDecodedHashTargetId();

    if (!tocSections.some((section) => section.id === targetId)) {
      return undefined;
    }

    setActiveSectionId(targetId);

    return schedulePilotHashScroll(targetId, () => setActiveSectionId(targetId));
  }, [isSwjtuReport, post.id, tocSections]);

  useEffect(() => {
    if (isSwjtuReport || tocSections.length === 0 || typeof window.IntersectionObserver !== "function") {
      return undefined;
    }

    const observedHeadings = tocSections
      .map((section) => document.getElementById(section.id))
      .filter(Boolean);

    let frameId = null;

    const updateActiveSection = () => {
      frameId = null;
      const readingLine = Math.min(PILOT_SCROLL_OFFSET, window.innerHeight * 0.3);
      const nextHeading = observedHeadings.reduce((closest, heading) => {
        const distance = Math.abs(heading.getBoundingClientRect().top - readingLine);
        return !closest || distance < closest.distance ? { heading, distance } : closest;
      }, null);

      if (nextHeading) {
        setActiveSectionId(nextHeading.heading.id);
      }
    };

    const scheduleActiveSectionUpdate = () => {
      if (frameId === null) {
        frameId = window.requestAnimationFrame(updateActiveSection);
      }
    };

    const observer = new window.IntersectionObserver(scheduleActiveSectionUpdate, {
      rootMargin: `-${PILOT_SCROLL_OFFSET}px 0px -45% 0px`,
      threshold: [0, 0.1, 0.5, 1]
    });

    observedHeadings.forEach((heading) => observer.observe(heading));
    window.addEventListener("scroll", scheduleActiveSectionUpdate, { passive: true });
    window.addEventListener("resize", scheduleActiveSectionUpdate);
    scheduleActiveSectionUpdate();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleActiveSectionUpdate);
      window.removeEventListener("resize", scheduleActiveSectionUpdate);
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [isSwjtuReport, post.id, tocSections]);

  const handleTocClick = (section) => {
    const wasMobileTocOpen = mobileTocRef.current?.open;
    if (mobileTocRef.current) mobileTocRef.current.open = false;
    const target = document.getElementById(section.id);

    if (!target) {
      return;
    }

    if (wasMobileTocOpen) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }

    setActiveSectionId(section.id);
    if (isSwjtuReport) {
      history.replaceState(null, "", `#${section.id}`);
    }

    if (isSwjtuReport) {
      scrollToPilotHeading(
        target,
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      );
      return;
    }

    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start"
    });
  };

  function renderTocItems(prefix) {
    return tocSections.map((section, index) => {
      const isActive = renderedActiveSectionId === section.id;
      return (
        <li key={section.id} className={isActive ? "active" : ""}>
          <button
            type="button"
            data-testid={`${prefix}-${index + 1}`}
            onClick={() => handleTocClick(section)}
            aria-current={isActive ? "true" : undefined}
            data-active={isActive ? "true" : undefined}
            data-section={section.id}
          >
            <span className="toc-index">{String(index + 1).padStart(2, "0")}</span>
            <span className="toc-label">{section.label}</span>
          </button>
        </li>
      );
    });
  }

  return (
    <ArticleMediaLightbox ownerKey={post.slug || post.id}>
    <section className={layoutClassName} aria-label="文章页" data-journey={journey && post.slug}
      style={journey && {
        "--opening": `url("${scene(journey.opening)}")`,
        "--opening-small": `url("${scene(journey.opening + "-small")}")`,
        "--closing": `url("${scene(journey.closing)}")`,
        "--closing-small": `url("${scene(journey.closing + "-small")}")`
      }}>
      {journey && <>
        <link rel="preload" as="image" href={scene(journey.opening)} media="(width > 820px)" fetchPriority="high" />
        <link rel="preload" as="image" href={scene(journey.opening + "-small")} media="(width <= 820px)" fetchPriority="high" />
        <JourneyBackdrop journey={post.slug} />
      </>}

      {regions.length > 0 && (
        <Suspense fallback={null}>
          <ProvinceBookmark regions={regions} provinces={post.provinces} journey={journey && post.slug} />
        </Suspense>
      )}
      <article className={articleClassName} lang="zh-Hans" data-post-slug={post.slug}>
        <header className="article-hero">
          {regions.length ? (
            <h1 className="travel-title" style={{ viewTransitionName: `story-${post.slug}` }}>{post.title}</h1>
          ) : <h1><SharedText>{post.title}</SharedText></h1>}
          <p className="hero-meta">
            <Link prefetch={false} href={`/sections/${post.section}`}><SharedText>{canonicalSectionLabel}</SharedText></Link>
            <time dateTime={post.date}>{post.date.replaceAll("-", ".")}</time>
            {!journey && <span>{post.reading.replace(/\s*min$/i, " 分钟")}</span>}
          </p>
          {isSwjtuReport && <p className="article-lede">{post.excerpt}</p>}
        </header>

        {!verificationOnly && tocSections.length > 0 ? (
          <details className="article-toc-mobile" ref={mobileTocRef} data-testid="article-toc-mobile">
            <summary>文章目录 <span>{tocSections.length} 节</span></summary>
            <nav aria-label="文章目录"><ol>{renderTocItems("mobile-toc")}</ol></nav>
          </details>
        ) : null}

        {children}

        {!verificationOnly ? <ArticleEndnote post={post} /> : null}

        {!verificationOnly ? <nav className="article-nav" aria-label="上一篇和下一篇文章">
          <div className="article-nav__item">
            {previousArticle ? (
              <Link prefetch={false} href={`/posts/${previousArticle.slug}`} data-testid="article-prev">
                <span className="article-nav__eyebrow">上一篇</span>
                <span className="article-nav__title">{previousArticle.title}</span>
              </Link>
            ) : null}
          </div>
          <div className="article-nav__item article-nav__item--next">
            {nextArticle ? (
              <Link prefetch={false} href={`/posts/${nextArticle.slug}`} data-testid="article-next">
                <span className="article-nav__eyebrow">下一篇</span>
                <span className="article-nav__title">{nextArticle.title}</span>
              </Link>
            ) : null}
          </div>
        </nav> : null}

        {!isSwjtuReport ? commentsSection : null}

      </article>

        {isSwjtuReport ? commentsSection : null}

        {tocSections.length > 0 && <aside className="rail rail-right" aria-label="目录">
          <h4><SharedText>目录</SharedText></h4>
          <ol>{renderTocItems("toc")}</ol>
        </aside>}
      </section>
    </ArticleMediaLightbox>
  );
}
