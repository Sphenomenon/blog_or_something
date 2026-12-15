import { useEffect, useState } from "react";

const VISIBILITY_THRESHOLD = 240;
const MIN_SCROLLABLE_DISTANCE = 120;
const SMOOTH_SCROLL_SAFETY_MS = 240;
const PROGRESS_RING_RADIUS = 22;
const PROGRESS_RING_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RING_RADIUS;

function getScrollState(articleStart, articleEnd) {
  const scrollingElement = document.scrollingElement || document.documentElement || document.body;
  const scrollTop = Math.max(0, scrollingElement?.scrollTop ?? window.scrollY ?? 0);
  const scrollableDistance = Math.max(0, (scrollingElement?.scrollHeight ?? 0) - (scrollingElement?.clientHeight ?? 0));
  const isArticle = Boolean(articleStart && articleEnd);
  // Count only the body: comments and adjacent articles must not extend reading progress.
  const start = isArticle ? Math.max(0, articleStart.getBoundingClientRect().bottom + scrollTop - window.innerHeight) : 0;
  const end = isArticle ? Math.max(start, articleEnd.getBoundingClientRect().top + scrollTop - window.innerHeight) : scrollableDistance;
  const progress = end > start ? Math.min(1, Math.max(0, (scrollTop - start) / (end - start))) : isArticle ? 1 : 0;
  const canScroll = scrollableDistance > MIN_SCROLLABLE_DISTANCE;

  return {
    canScroll,
    isVisible: canScroll && scrollTop > VISIBILITY_THRESHOLD,
    progress: Math.round(progress * 100),
    isArticle,
  };
}

export function BackToTop({ routeKey }) {
  const [scrollState, setScrollState] = useState(() => ({
    canScroll: false,
    isVisible: false,
    progress: 0,
    isArticle: false,
  }));

  useEffect(() => {
    const articleStart = document.querySelector("article.prose > .article-hero");
    const articleEnd = document.querySelector("[data-article-reading-end]");
    let animationFrame = null;

    function updateScrollState() {
      animationFrame = null;
      const next = getScrollState(articleStart, articleEnd);
      setScrollState((current) =>
        current.progress === next.progress && current.isVisible === next.isVisible &&
        current.canScroll === next.canScroll && current.isArticle === next.isArticle ? current : next
      );
    }

    function requestScrollStateUpdate() {
      if (animationFrame !== null) {
        return;
      }

      animationFrame = window.requestAnimationFrame(updateScrollState);
    }

    updateScrollState();
    const routeUpdateTimer = window.setTimeout(requestScrollStateUpdate, 120);

    window.addEventListener("scroll", requestScrollStateUpdate, { passive: true });
    window.addEventListener("resize", requestScrollStateUpdate);
    const resizeObserver = typeof window.ResizeObserver === "function" ? new window.ResizeObserver(requestScrollStateUpdate) : null;
    resizeObserver?.observe(document.body);

    return () => {
      window.clearTimeout(routeUpdateTimer);
      if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
      }
      window.removeEventListener("scroll", requestScrollStateUpdate);
      window.removeEventListener("resize", requestScrollStateUpdate);
      resizeObserver?.disconnect();
    };
  }, [routeKey]);

  function handleBackToTop() {
    const shouldReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = shouldReduceMotion ? "auto" : "smooth";

    window.scrollTo({
      top: 0,
      behavior,
    });

    if (!shouldReduceMotion) {
      window.setTimeout(() => {
        if (window.scrollY > 12) {
          window.scrollTo({ top: 0, behavior: "auto" });
        }
      }, SMOOTH_SCROLL_SAFETY_MS);
    }
  }

  const progressOffset = PROGRESS_RING_CIRCUMFERENCE * (1 - scrollState.progress / 100);

  if (!scrollState.canScroll) {
    return null;
  }

  return (
    <button
      type="button"
      className="back-to-top"
      data-testid="back-to-top"
      data-visible={scrollState.isVisible}
      aria-label="返回顶部"
      aria-hidden={scrollState.isVisible ? undefined : "true"}
      disabled={!scrollState.isVisible}
      onClick={handleBackToTop}
      tabIndex={scrollState.isVisible ? 0 : -1}
    >
      <svg
        className="back-to-top__progress"
        viewBox="0 0 56 56"
        role="progressbar"
        aria-label={scrollState.isArticle ? "正文阅读进度" : "页面浏览进度"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={scrollState.progress}
      >
        <circle className="back-to-top__track" cx="28" cy="28" r={PROGRESS_RING_RADIUS} />
        <circle
          className="back-to-top__meter"
          data-testid="back-to-top-progress"
          cx="28"
          cy="28"
          r={PROGRESS_RING_RADIUS}
          strokeDasharray={PROGRESS_RING_CIRCUMFERENCE}
          strokeDashoffset={progressOffset}
        />
      </svg>
      <span className="back-to-top__label">{scrollState.isArticle ? `${scrollState.progress}%` : "顶部"}</span>
    </button>
  );
}
