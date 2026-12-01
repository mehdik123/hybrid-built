import { type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";

type FadeUpOpts = {
  start?: string;
  once?: boolean;
  y?: number;
  duration?: number;
  ease?: string;
};

/** y: 40, opacity: 0 → rest. Reduced motion: 200ms fade. */
export const useFadeUp = (ref: RefObject<HTMLElement | null>, opts: FadeUpOpts = {}) => {
  const {
    start = "top 88%",
    once = true,
    y = 40,
    duration = 1,
    ease = "power3.out",
  } = opts;

  useGSAP(
    () => {
      registerGsap();
      const el = ref.current;
      if (!el) return;

      if (prefersReducedMotion()) {
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" });
        return;
      }

      gsap.from(el, {
        y,
        opacity: 0,
        duration,
        ease,
        scrollTrigger: {
          trigger: el,
          start,
          once,
        },
      });
    },
    { scope: ref, dependencies: [start, once, y, duration, ease] }
  );
};
