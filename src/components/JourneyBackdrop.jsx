"use client";

import { useEffect, useRef } from "react";
import { scroll, useReducedMotion } from "framer-motion";

export function JourneyBackdrop({ journey }) {
  const backdrop = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const frame = backdrop.current;
    const layout = frame.parentElement;
    const turn = layout.querySelector("[data-journey-turn]");
    const station = layout.querySelector("[data-journey-station]");
    // Track the paragraph itself so edits and different line wraps move the cue.
    const stopScene = turn && scroll((progress) => {
      frame.style.setProperty("--dissolve", reduced ? Number(progress >= 0.5) : progress);
    }, { target: turn, offset: ["start 94%", "start 32%"] });

    const stopTrain = station && scroll((progress) => {
      layout.style.setProperty("--train", reduced ? Number(progress >= 0.5) : progress);
    }, { target: station, offset: ["start 85%", "start 18%"] });

    return () => {
      stopScene?.();
      stopTrain?.();
    };
  }, [journey, reduced]);

  return <div className="journey-backdrop" ref={backdrop} aria-hidden="true" />;
}
