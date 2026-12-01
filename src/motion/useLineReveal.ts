import { type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, SplitText, prefersReducedMotion, registerGsap } from "@/lib/gsap";

type LineRevealOpts = {
  start?: string;
  once?: boolean;
  duration?: number;
  stagger?: number;
  ease?: string;
  /** Force lines-only split (required for Arabic). Default true. */
  linesOnly?: boolean;
};

/**
 * Masked line reveal: SplitText type "lines" + mask "lines",
 * yPercent 110 → 0. Arabic stays lines-only (never chars/words).
 */
export const useLineReveal = (
  ref: RefObject<HTMLElement | null>,
  opts: LineRevealOpts = {}
) => {
  const {
    start = "top 85%",
    once = true,
    duration = 1.1,
    stagger = 0.08,
    ease = "power4.out",
  } = opts;

  useGSAP(
    () => {
      registerGsap();
      const el = ref.current;
      if (!el) return;

      if (prefersReducedMotion()) {
        gsap.set(el, { opacity: 1 });
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" });
        return;
      }

      const split = SplitText.create(el, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit: (self) =>
          gsap.from(self.lines, {
            yPercent: 110,
            duration,
            ease,
            stagger,
            scrollTrigger: {
              trigger: el,
              start,
              once,
            },
          }),
      });

      return () => {
        split.revert();
      };
    },
    { scope: ref, dependencies: [start, once, duration, stagger, ease] }
  );
};
