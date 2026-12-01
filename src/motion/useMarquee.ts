import { useEffect, useRef, type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { useLanguage } from "@/contexts/AppContext";

type MarqueeOpts = {
  /** Base speed in px/s. */
  speed?: number;
  /** Max velocity multiplier from Lenis scroll. */
  maxBoost?: number;
};

/**
 * Infinite horizontal loop. Base 40px/s, Lenis velocity boost (clamped 4x),
 * direction flips on scroll up. Reversed in RTL.
 *
 * Markup: wrap duplicated content in [data-marquee-track] so width/2 wraps cleanly.
 */
export const useMarquee = (
  ref: RefObject<HTMLElement | null>,
  opts: MarqueeOpts = {}
) => {
  const { speed = 40, maxBoost = 4 } = opts;
  const { getVelocity, getDirection, enabled } = useSmoothScroll();
  const { isRTL } = useLanguage();
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  useGSAP(
    () => {
      registerGsap();
      const el = ref.current;
      if (!el) return;

      const track = (el.querySelector("[data-marquee-track]") as HTMLElement | null) ?? el;

      if (prefersReducedMotion()) {
        gsap.set(track, { x: 0 });
        return;
      }

      const loopWidth = Math.max(track.scrollWidth / 2, 1);
      const duration = loopWidth / speed;
      // RTL: content travels the opposite way by default.
      const forward = isRTL ? loopWidth : -loopWidth;

      gsap.set(track, { x: 0 });

      const tween = gsap.to(track, {
        x: forward,
        duration,
        ease: "none",
        repeat: -1,
        modifiers: {
          x: gsap.utils.unitize(gsap.utils.wrap(Math.min(0, forward), Math.max(0, forward))),
        },
      });

      tweenRef.current = tween;

      return () => {
        tween.kill();
        tweenRef.current = null;
      };
    },
    { scope: ref, dependencies: [speed, isRTL] }
  );

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let raf = 0;
    const tick = () => {
      const tween = tweenRef.current;
      if (tween) {
        const velocity = enabled ? Math.abs(getVelocity()) : 0;
        const scrollDir = enabled ? getDirection() : 0;
        // scrollDir > 0 = down → keep base direction; up → reverse.
        const dirSign = scrollDir < 0 ? -1 : 1;
        const boost = gsap.utils.clamp(1, maxBoost, 1 + velocity / 1200);
        gsap.to(tween, {
          timeScale: dirSign * boost,
          duration: 0.45,
          ease: "power2.out",
          overwrite: true,
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled, getVelocity, getDirection, maxBoost]);
};
