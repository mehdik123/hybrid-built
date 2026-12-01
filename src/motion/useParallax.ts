import { type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import {
  gsap,
  prefersReducedMotion,
  isMobileViewport,
  registerGsap,
} from "@/lib/gsap";

type ParallaxOpts = {
  amount?: number;
  start?: string;
  end?: string;
  scrub?: number;
};

/**
 * yPercent: -amount scrubbed.
 * The Grind triggers: start "top bottom", end "bottom top", scrub 0.8.
 * Skipped on mobile and reduced motion.
 */
export const useParallax = (
  ref: RefObject<HTMLElement | null>,
  amount = 10,
  opts: ParallaxOpts = {}
) => {
  const {
    start = "top bottom",
    end = "bottom top",
    scrub = 0.8,
  } = opts;

  useGSAP(
    () => {
      registerGsap();
      const el = ref.current;
      if (!el) return;
      if (prefersReducedMotion() || isMobileViewport()) return;

      gsap.fromTo(
        el,
        { yPercent: amount },
        {
          yPercent: -amount,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start,
            end,
            scrub,
          },
        }
      );
    },
    { scope: ref, dependencies: [amount, start, end, scrub] }
  );
};
