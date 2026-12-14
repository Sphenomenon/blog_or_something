import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { site, sections } from "../data/yaml-loader.js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { navigateFromLink } from "../lib/navigation.js";
import { navigationTransition, reducedMotionTransition } from "../lib/motion.js";

const MotionLink = motion.create(Link);

const secondaryViews = [
  { id: "archive", label: site.nav_archive_label },
  { id: "about", label: site.nav_about_label },
  { id: "food-map", label: "美食地图" }
];

export function SiteHeader({ routeKey, activeSectionSlug, activeView, query, onQueryChange, onSearchSubmit }) {
  const router = useRouter();
  const headerRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [panelState, setPanelState] = useState({ routeKey, value: null });
  const panel = panelState.routeKey === routeKey ? panelState.value : null;
  const searchInputRef = useRef(null);
  const menuToggleRef = useRef(null);
  const searchToggleRef = useRef(null);

  useEffect(() => {
    if (panel === "search") searchInputRef.current?.focus();
  }, [panel]);

  useEffect(() => {
    setPanelState((current) => current.routeKey === routeKey ? current : { routeKey, value: null });
  }, [routeKey]);

  // React briefly suspends delegated clicks while taking a view-transition
  // snapshot. Forward only missed header clicks to Next after capture.
  useEffect(() => {
    let pending;
    function resumeLink(event) {
      const transition = document.activeViewTransition;
      if (event.defaultPrevented) pending = null;
      if (!transition || event.defaultPrevented) return;
      const header = headerRef.current;
      let link = event.target.closest(".site-header a[href]");
      if (!link && event.target === document.documentElement && event.detail) {
        link = [...header.querySelectorAll("a[href]")].find((anchor) => {
          const { left, right, top, bottom } = anchor.getBoundingClientRect();
          return event.clientX >= left && event.clientX < right && event.clientY >= top && event.clientY < bottom;
        });
      }
      if (link) navigateFromLink(event, () => {
        pending = event;
        transition.finished.then(() => {
          if (pending === event) router.push(link.getAttribute("href"));
        });
      }, link);
    }
    window.addEventListener("click", resumeLink);
    return () => {
      pending = null;
      window.removeEventListener("click", resumeLink);
    };
  }, [router]);

  function setPanel(value) {
    setPanelState({ routeKey, value });
  }

  function handleEscape(event) {
    if (event.key !== "Escape" || !panel) return;
    event.preventDefault();
    (panel === "search" ? searchToggleRef : menuToggleRef).current?.focus();
    setPanel(null);
  }

  return (
    <header ref={headerRef} className="site-header" data-header-panel={panel ?? "closed"} data-header-view={activeView} onKeyDown={handleEscape}>
      <MotionLink prefetch={false} onNavigate={panel ? () => setPanel(null) : undefined} tabIndex={0} className="brand" data-testid="brand-home" href="/"
        whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
        transition={shouldReduceMotion ? reducedMotionTransition : navigationTransition}>
        <span className="brand-title">{site.brand_name}</span>
      </MotionLink>

      <div className="site-header__controls">
        <button ref={searchToggleRef} type="button" data-testid="header-search-toggle" aria-expanded={panel === "search"} aria-controls="site-search" aria-label="搜索文章" onClick={() => setPanel(panel === "search" ? null : "search")}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg>
        </button>
        <button ref={menuToggleRef} type="button" data-testid="header-menu-toggle" aria-expanded={panel === "menu"} aria-controls="site-sections-nav site-secondary-nav" onClick={() => setPanel(panel === "menu" ? null : "menu")}>
          {panel === "menu" ? "收起" : "菜单"}
        </button>
      </div>

      <nav id="site-sections-nav" className="site-nav site-nav--sections" aria-label="主导航：栏目">
        {sections.map((section) => (
          <MotionLink prefetch={false} onNavigate={panel ? () => setPanel(null) : undefined}
            tabIndex={0}
            key={section.slug}
            className={activeSectionSlug === section.slug ? "active" : ""}
            data-testid={`nav-section-${section.slug}`}
            href={`/sections/${section.slug}`}
            aria-current={activeSectionSlug === section.slug ? "page" : undefined}
            whileHover={shouldReduceMotion ? undefined : { scale: 1.045 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
            transition={shouldReduceMotion ? reducedMotionTransition : navigationTransition}
          >
            {section.shortLabel}
          </MotionLink>
        ))}
      </nav>

      <nav id="site-secondary-nav" className="site-nav site-nav--secondary" aria-label="辅助导航">
        {secondaryViews.map((view) => (
          <MotionLink prefetch={false} onNavigate={panel ? () => setPanel(null) : undefined}
            tabIndex={0}
            key={view.id}
            className={activeView === view.id ? "active" : ""}
            data-testid={`nav-${view.id}`}
            href={`/${view.id}`}
            aria-current={activeView === view.id ? "page" : undefined}
            whileHover={shouldReduceMotion ? undefined : { scale: 1.045 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
            transition={shouldReduceMotion ? reducedMotionTransition : navigationTransition}
          >
            {view.label}
          </MotionLink>
        ))}
      </nav>

      <form
        id="site-search"
        className="search-box"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          setPanel(null);
          if (window.matchMedia("(width <= 780px)").matches) searchToggleRef.current?.focus();
          onSearchSubmit();
        }}
      >
        <label htmlFor="q" className="sr-only">
          {site.search_label}
        </label>
        <input
          ref={searchInputRef}
          id="q"
          data-testid="search-query"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={site.search_placeholder}
        />
      </form>
    </header>
  );
}
