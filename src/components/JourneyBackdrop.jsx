"use client";

import { useEffect, useRef } from "react";
import { scroll } from "framer-motion/dom";

export function JourneyBackdrop({ journey }) {
  const backdrop = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 820px)");
    const frame = backdrop.current;
    const layout = frame.parentElement;
    const turn = layout.querySelector("[data-journey-turn]");
    const station = layout.querySelector("[data-journey-station]");
    // Track the paragraph itself so edits and different line wraps move the cue.
    const stopScene = turn && scroll((progress, { y }) => {
      // On small screens the second picture sits above the cue paragraph.
      const lead = mobile.matches ? 1.8 : 1.4;
      if (!layout.hasAttribute("data-closing") && y.targetOffset - y.current <= y.containerLength * lead) {
        layout.setAttribute("data-closing", "");
      }
      frame.style.setProperty("--dissolve", reduced.matches ? Number(progress >= 0.5) : progress);
    }, { target: turn, offset: ["start 94%", "start 32%"] });

    const stopTrain = station && scroll((progress) => {
      layout.style.setProperty("--train", reduced.matches ? Number(progress >= 0.5) : progress);
    }, { target: station, offset: ["start 85%", "start 18%"] });

    return () => {
      layout.removeAttribute("data-closing");
      stopScene?.();
      stopTrain?.();
    };
  }, [journey]);

  return <div className="journey-backdrop" ref={backdrop} aria-hidden="true" />;
}
