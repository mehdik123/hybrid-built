import { type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { useLanguage } from "@/contexts/AppContext";
import { observeInView } from "@/motion/inView";

type MarqueeOpts = {
  /** Constant speed in px/s. */
  speed?: number;
};

/**
 * Infinite horizontal loop at a constant speed, independent of scroll.
 * Reversed in RTL. Paused (and de-promoted) while off screen.
 *
 * Markup: wrap duplicated content in [data-marquee-track] so width/2 wraps cleanly.
 */
export const useMarquee = (ref: RefObject<HTMLElement | null>, opts: MarqueeOpts = {}) => {
  const { speed = 40 } = opts;
  const { isRTL } = useLanguage();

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
      const forward = isRTL ? loopWidth : -loopWidth;

      gsap.set(track, { x: 0 });
      const tween = gsap.to(track, {
        x: forward,
        duration: loopWidth / speed,
        ease: "none",
        repeat: -1,
        paused: true,
        modifiers: {
          x: gsap.utils.unitize(gsap.utils.wrap(Math.min(0, forward), Math.max(0, forward))),
        },
      });

      const disconnect = observeInView(el, (inView) => {
        if (inView) {
          track.style.willChange = "transform";
          tween.play();
        } else {
          tween.pause();
          track.style.willChange = "";
        }
      });

      return () => {
        disconnect();
        tween.kill();
      };
    },
    // Text language can change without rebuilding the tween; RTL flips direction.
    { scope: ref, dependencies: [speed, isRTL] }
  );
};
