import Lenis from "lenis";
import {
  gsap,
  ScrollTrigger,
  prefersReducedMotion,
} from "@/lib/gsap";

export type SmoothScrollToOptions = {
  duration?: number;
  easing?: (t: number) => number;
  offset?: number;
  immediate?: boolean;
};

export const defaultScrollEasing = (t: number) => 1 - Math.pow(1 - t, 4);

export type SmoothScrollHandle = {
  lenis: Lenis | null;
  enabled: boolean;
  scrollTo: (target: string | number | HTMLElement, opts?: SmoothScrollToOptions) => void;
  destroy: () => void;
};

const isFinePointer = () =>
  typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;

/**
 * Lenis driven only by GSAP ticker (no second rAF), synced to ScrollTrigger.
 * Desktop fine-pointer only. Disabled when the footer motion toggle is "reduced".
 * Ignores OS prefers-reduced-motion (Grind behaviour).
 */
export const createSmoothScroll = (): SmoothScrollHandle => {
  const disabled = prefersReducedMotion() || !isFinePointer();

  if (disabled || typeof window === "undefined") {
    return {
      lenis: null,
      enabled: false,
      scrollTo: (target, opts) => {
        if (typeof target === "number") {
          window.scrollTo({ top: target, behavior: opts?.immediate ? "auto" : "smooth" });
          return;
        }
        const el =
          typeof target === "string" ? document.querySelector(target) : target;
        el?.scrollIntoView({ behavior: opts?.immediate ? "auto" : "smooth", block: "start" });
      },
      destroy: () => undefined,
    };
  }

  ScrollTrigger.config({ ignoreMobileResize: true });

  const lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    wheelMultiplier: 1,
    syncTouch: false,
    autoRaf: false,
  });

  lenis.on("scroll", ScrollTrigger.update);

  const tickerFn = (time: number) => {
    lenis.raf(time * 1000);
  };
  gsap.ticker.add(tickerFn);
  // Keep default lag smoothing so a long task / tab background does not dump one huge
  // delta into Lenis + scrubbed ScrollTriggers on the next frame.
  gsap.ticker.lagSmoothing(500, 33);

  const scrollTo: SmoothScrollHandle["scrollTo"] = (target, opts = {}) => {
    const {
      duration = 1.4,
      easing = defaultScrollEasing,
      offset = 0,
      immediate = false,
    } = opts;

    if (typeof target === "number") {
      lenis.scrollTo(target + offset, { duration: immediate ? 0 : duration, easing });
      return;
    }

    const el = typeof target === "string" ? document.querySelector(target) : target;
    if (!el) return;
    lenis.scrollTo(el as HTMLElement, {
      offset,
      duration: immediate ? 0 : duration,
      easing,
    });
  };

  return {
    lenis,
    enabled: true,
    scrollTo,
    destroy: () => {
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
    },
  };
};
