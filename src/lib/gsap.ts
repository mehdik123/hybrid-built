import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { Flip } from "gsap/Flip";
import { isMotionReduced } from "@/lib/motionMode";

let registered = false;

export const registerGsap = () => {
  if (registered) return;
  gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin, Flip, useGSAP);
  registered = true;
};

/** Register once, then reuse everywhere. */
export const getGsap = () => {
  registerGsap();
  return { gsap, ScrollTrigger, SplitText, Draggable, InertiaPlugin, Flip, useGSAP };
};

/**
 * Manual "Reduce motion" footer toggle only (dataset.motion / localStorage).
 * Does NOT read the OS prefers-reduced-motion media query — matches thegrind.nl.
 */
export const prefersReducedMotion = () => isMotionReduced();

/** True when viewport is under 768px: no pin / scrub scale scenes. */
export const isMobileViewport = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

/** Native touch: Lenis off, keep native scroll. */
export const isTouchDevice = () =>
  typeof window !== "undefined" &&
  ("ontouchstart" in window || navigator.maxTouchPoints > 0);

export { gsap, ScrollTrigger, SplitText, Draggable, InertiaPlugin, Flip, useGSAP };
