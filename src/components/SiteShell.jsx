"use client";

import { createContext, useContext, useEffect, useRef, useState, ViewTransition } from "react";
import { usePathname, useRouter, useSelectedLayoutSegments } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { getSectionBySlug } from "../data/sections.js";
import { SiteHeader } from "./SiteHeader.jsx";
import { MusicEasterEgg } from "./MusicEasterEgg.jsx";
import { BackToTop } from "./BackToTop.jsx";
import { TextRouteFrame } from "./TextRouteFrame.jsx";

const GREETING_SESSION_KEY = "nocturne:greeting-dismissed";
const NETLIFY_IDENTITY_SCRIPT_URL = "https://identity.netlify.com/v1/netlify-identity-widget.js";
const HomeContext = createContext(null);

export function useHomeState() {
  return useContext(HomeContext);
}

export function SiteShell({ children, postSections }) {
  const pathname = usePathname();
  const [segment, slug] = useSelectedLayoutSegments();
  const router = useRouter();
  const isHome = pathname === "/";
  const activeSection = segment === "sections" ? slug : segment === "posts" ? postSections[slug] : "";
  const landscape = getSectionBySlug(activeSection)?.background;
  const kind = isHome ? "home" : segment === "sections" ? "section" : segment === "posts" ? "post" : segment;
  const shouldReduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [tagFilter, setTagFilter] = useState("All");
  const [greetingDismissed, setGreetingDismissed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [scrollToResults, setScrollToResults] = useState(false);
  const greeting = isHome && !greetingDismissed;
  const filters = useRef([query, statusFilter, tagFilter]);

  useEffect(() => {
    try {
      setGreetingDismissed(sessionStorage.getItem(GREETING_SESSION_KEY) === "true");
    } catch {
      // The greeting stays available in memory when storage is disabled.
    }
  }, []);

  useEffect(() => {
    const next = [query, statusFilter, tagFilter];
    const changed = next.some((value, index) => filters.current[index] !== value);
    filters.current = next;
    if (!isHome || !changed) {
      setRefreshing(false);
      return;
    }
    setRefreshing(true);
    const timer = setTimeout(() => setRefreshing(false), 220);
    return () => clearTimeout(timer);
  }, [query, statusFilter, tagFilter, isHome]);

  useEffect(() => {
    if (!isHome || greeting || !scrollToResults) return;
    document.getElementById("home-archive-index")?.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth", block: "start"
    });
    setScrollToResults(false);
  }, [isHome, greeting, scrollToResults, shouldReduceMotion]);

  useEffect(() => {
    if (document.querySelector('script[data-netlify-identity-widget="true"]')) {
      return undefined;
    }

    let idleCallbackId = null;
    let fallbackTimerId = null;
    let didScheduleScript = false;

    function appendIdentityWidget() {
      if (didScheduleScript || document.querySelector('script[data-netlify-identity-widget="true"]')) {
        return;
      }

      didScheduleScript = true;
      const script = document.createElement("script");
      script.src = NETLIFY_IDENTITY_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.dataset.netlifyIdentityWidget = "true";
      document.body.appendChild(script);
    }

    if ("requestIdleCallback" in window) {
      idleCallbackId = window.requestIdleCallback(appendIdentityWidget, { timeout: 2500 });
    } else {
      fallbackTimerId = window.setTimeout(appendIdentityWidget, 1200);
    }

    return () => {
      if (idleCallbackId !== null) {
        window.cancelIdleCallback(idleCallbackId);
      }
      if (fallbackTimerId !== null) {
        window.clearTimeout(fallbackTimerId);
      }
    };
  }, []);

  function dismissGreeting() {
    setGreetingDismissed(true);
    try {
      sessionStorage.setItem(GREETING_SESSION_KEY, "true");
    } catch {
      // In-memory dismissal still works with storage disabled.
    }
  }

  function submitSearch() {
    dismissGreeting();
    setScrollToResults(true);
    if (!isHome) router.push("/");
  }

  const home = {
    query, statusFilter, setStatusFilter, tagFilter, setTagFilter, greeting, dismissGreeting,
    replayGreeting() {
      window.scrollTo({ top: 0, behavior: "instant" });
      setGreetingDismissed(false);
    }
  };

  return (
    <HomeContext.Provider value={home}>
      <div className="app-shell" data-section={activeSection} data-view={kind}>
        {!greeting && <div className="landscape" aria-hidden="true"
          style={landscape ? { backgroundImage: `url("${landscape}")` } : undefined} />}
        {!greeting && <SiteHeader routeKey={pathname} activeSectionSlug={activeSection}
          activeView={kind} query={query} onQueryChange={setQuery} onSearchSubmit={submitSearch} />}
        <ViewTransition name="nocturne-route" update="nocturne-page" share="nocturne-page">
          <main className="route-stage" data-route-kind={kind} data-route-path={pathname}
            data-transition-state="idle" data-list-transition-state={refreshing ? "refreshing" : "idle"}>
            <TextRouteFrame pathname={pathname} greeting={greeting}>{children}</TextRouteFrame>
          </main>
        </ViewTransition>
        <MusicEasterEgg variant={isHome ? "full" : "mini"} isHomeReady={!greeting} />
        <BackToTop routeKey={pathname} />
      </div>
    </HomeContext.Provider>
  );
}
