import { useLayoutEffect, useRef } from "react";
import { invalidateTextTransition, prepareTextTransition } from "../lib/text-transition.js";

export function TextRouteFrame({ children, greeting, pathname }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const frame = ref.current;
    invalidateTextTransition(frame);
    if (!window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    prepareTextTransition(frame, { transition: true });
    if (greeting || frame.querySelector(".travel, .article-layout--travel") || !document.startViewTransition) return;

    let request = null;
    const refresh = () => {
      if (request !== null) return;
      request = window.requestAnimationFrame(() => {
        request = null;
        try {
          if (document.documentElement.matches(":active-view-transition")) {
            refresh();
            return;
          }
        } catch { /* Browsers without the selector still refresh normally. */ }
        prepareTextTransition(frame);
      });
    };
    const prepare = (event) => {
      if (event.type === "keydown" && !["Enter", " "].includes(event.key)) return;
      if (!event.target.closest?.("a[href], button")) return;
      prepareTextTransition(frame);
    };
    // Refresh at rest for history navigation. Link activation still measures synchronously.
    window.addEventListener("scrollend", refresh);
    window.addEventListener("resize", refresh, { passive: true });
    document.addEventListener("pointerdown", prepare, true);
    document.addEventListener("keydown", prepare, true);
    const observer = new ResizeObserver(refresh);
    observer.observe(frame);
    const contentObserver = new MutationObserver(() => {
      invalidateTextTransition(frame);
      refresh();
    });
    contentObserver.observe(frame, { childList: true, subtree: true });
    return () => {
      if (request !== null) window.cancelAnimationFrame(request);
      window.removeEventListener("scrollend", refresh);
      window.removeEventListener("resize", refresh);
      document.removeEventListener("pointerdown", prepare, true);
      document.removeEventListener("keydown", prepare, true);
      observer.disconnect();
      contentObserver.disconnect();
    };
  }, [pathname, greeting]);

  return (
      <div ref={ref} className={`route-frame route-transition-frame${greeting ? " route-frame--greeting" : ""}`} data-entry-motion="text">
        {children}
      </div>
  );
}
