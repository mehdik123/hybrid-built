import { type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";

type ClipRevealOpts = {
  start?: string;
  once?: boolean;
  radius?: number;
  duration?: number;
  ease?: string;
  /** Selector for the inner image that scales 1.25 → 1. Defaults to img / video / [data-clip-inner]. */
  inner?: string;
};

/**
 * Image reveal: clip-path inset(100% 0 0 0 round R) → inset(0),
 * inner media scale 1.25 → 1.
 */
export const useClipReveal = (
  ref: RefObject<HTMLElement | null>,
  opts: ClipRevealOpts = {}
) => {
  const {
    start = "top 85%",
    once = true,
    radius = 16,
    duration = 1.3,
    ease = "expo.out",
    inner = "img, video, [data-clip-inner]",
  } = opts;

  useGSAP(
    () => {
      registerGsap();
      const el = ref.current;
      if (!el) return;

      const media = el.querySelector(inner) as HTMLElement | null;

      if (prefersReducedMotion()) {
        gsap.set(el, { clipPath: `inset(0% 0 0 0 round ${radius}px)`, opacity: 1 });
        if (media) gsap.set(media, { scale: 1 });
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: "none" });
        return;
      }

      gsap.set(el, {
        clipPath: `inset(100% 0 0 0 round ${radius}px)`,
        willChange: "clip-path",
      });
      if (media) gsap.set(media, { scale: 1.25, transformOrigin: "center center" });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start,
          once,
        },
      });

      tl.to(el, {
        clipPath: `inset(0% 0 0 0 round ${radius}px)`,
        duration,
        ease,
      });

      if (media) {
        tl.to(
          media,
          {
            scale: 1,
            duration,
            ease,
          },
          0
        );
      }
    },
    { scope: ref, dependencies: [start, once, radius, duration, ease, inner] }
  );
};
