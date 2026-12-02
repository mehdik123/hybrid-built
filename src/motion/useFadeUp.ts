import { useEffect, useRef, type RefObject } from "react";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { registerReveal } from "@/motion/revealRegistry";

type FadeUpOpts = {
  y?: number;
  duration?: number;
  ease?: string;
  mountDelay?: number;
};

export const useFadeUp = (ref: RefObject<HTMLElement | null>, opts: FadeUpOpts = {}) => {
  const { y = 40, duration = 1, ease = "power3.out", mountDelay } = opts;
  const playedRef = useRef(false);

  useEffect(() => {
    registerGsap();
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion() || playedRef.current) {
      playedRef.current = true;
      return;
    }

    let tween: gsap.core.Tween | null = null;
    let io: IntersectionObserver | null = null;
    let mountTimer: number | null = null;
    let armed = false;

    const showFinal = () => {
      gsap.set(el, { y: 0, opacity: 1, clearProps: "transform,opacity" });
      playedRef.current = true;
    };

    const play = () => {
      if (playedRef.current) return;
      playedRef.current = true;
      tween = gsap.fromTo(
        el,
        { y, opacity: 0 },
        { y: 0, opacity: 1, duration, ease, clearProps: "transform" }
      );
    };

    if (mountDelay != null) {
      gsap.set(el, { y, opacity: 0 });
      mountTimer = window.setTimeout(play, mountDelay);
    } else {
      // Use IntersectionObserver's boundingClientRect to avoid synchronous reflow at mount.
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
            gsap.set(el, { y, opacity: 0 });
            return;
          }
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            play();
            io?.disconnect();
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0 }
      );
      io.observe(el);
    }

    const unregister = registerReveal({
      el,
      played: () => playedRef.current,
      complete: () => {
        if (playedRef.current) return;
        showFinal();
        tween?.progress(1);
        io?.disconnect();
      },
    });

    return () => {
      unregister();
      io?.disconnect();
      if (mountTimer != null) window.clearTimeout(mountTimer);
      tween?.kill();
    };
  }, [ref, y, duration, ease, mountDelay]);
};
