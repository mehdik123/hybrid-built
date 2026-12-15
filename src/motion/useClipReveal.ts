import { useEffect, useRef, type RefObject } from "react";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { registerReveal } from "@/motion/revealRegistry";

type ClipRevealOpts = {
  radius?: number;
  duration?: number;
  ease?: string;
  inner?: string;
};

/**
 * Media reveal without animating clip-path (paint-heavy on large images).
 * Parent keeps overflow:hidden + radius; inner media scales down into place.
 */
export const useClipReveal = (
  ref: RefObject<HTMLElement | null>,
  opts: ClipRevealOpts = {}
) => {
  const {
    radius = 16,
    duration = 0.9,
    ease = "expo.out",
    inner = "img, video, [data-clip-inner]",
  } = opts;
  const playedRef = useRef(false);

  useEffect(() => {
    registerGsap();
    const el = ref.current;
    if (!el) return;
    const media = el.querySelector(inner) as HTMLElement | null;

    if (prefersReducedMotion() || playedRef.current) {
      if (media) gsap.set(media, { scale: 1, yPercent: 0, clearProps: "willChange" });
      playedRef.current = true;
      return;
    }

    let tl: gsap.core.Timeline | null = null;
    let io: IntersectionObserver | null = null;
    let armed = false;

    const showFinal = () => {
      if (media) gsap.set(media, { scale: 1, yPercent: 0, clearProps: "willChange,transform" });
      playedRef.current = true;
    };

    const play = () => {
      if (playedRef.current) return;
      playedRef.current = true;
      if (!media) return;
      tl = gsap.timeline({
        onComplete: () => {
          media.style.willChange = "";
        },
      });
      tl.to(media, {
        scale: 1,
        yPercent: 0,
        duration,
        ease,
      });
    };

    // Opens while the block is still 25% below the fold; IO avoids synchronous reflow on mount.
    io = new IntersectionObserver(
      ([entry]) => {
        if (playedRef.current) {
          io?.disconnect();
          return;
        }
        if (!armed) {
          armed = true;
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            showFinal();
            io?.disconnect();
            return;
          }
          el.style.overflow = "hidden";
          el.style.borderRadius = `${radius}px`;
          if (media) {
            media.style.willChange = "transform";
            gsap.set(media, { scale: 1.18, yPercent: 14, transformOrigin: "center center" });
          }
          return;
        }
        if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 1.25) {
          play();
          io?.disconnect();
        }
      },
      { rootMargin: "0px 0px 25% 0px", threshold: 0 }
    );
    io.observe(el);

    const unregister = registerReveal({
      el,
      played: () => playedRef.current,
      complete: () => {
        if (playedRef.current) return;
        showFinal();
        tl?.progress(1);
        io?.disconnect();
      },
    });

    return () => {
      unregister();
      io?.disconnect();
      tl?.kill();
    };
  }, [ref, radius, duration, ease, inner]);
};
