import { useEffect, useRef, type RefObject } from "react";
import { gsap, SplitText, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { registerReveal } from "@/motion/revealRegistry";

type LineRevealOpts = {
  duration?: number;
  stagger?: number;
  ease?: string;
  /** Play on mount after delay (hero). */
  mountDelay?: number;
};

/**
 * Masked line reveal via IntersectionObserver (not ScrollTrigger).
 * If already past the viewport bottom on mount → final state instantly.
 */
export const useLineReveal = (
  ref: RefObject<HTMLElement | null>,
  opts: LineRevealOpts = {}
) => {
  const {
    duration = 1.1,
    stagger = 0.08,
    ease = "power4.out",
    mountDelay,
  } = opts;
  const playedRef = useRef(false);

  useEffect(() => {
    registerGsap();
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      playedRef.current = true;
      return;
    }

    let split: SplitText | null = null;
    let tween: gsap.core.Tween | null = null;
    let io: IntersectionObserver | null = null;

    const showFinal = (lines: Element[]) => {
      gsap.set(lines, { yPercent: 0, clearProps: "transform" });
      playedRef.current = true;
    };

    const play = (lines: Element[]) => {
      if (playedRef.current || !lines.length) return;
      playedRef.current = true;
      tween = gsap.fromTo(
        lines,
        { yPercent: 110 },
        { yPercent: 0, duration, ease, stagger }
      );
    };

    const alreadyPast = () => el.getBoundingClientRect().top < window.innerHeight;

    split = SplitText.create(el, {
      type: "lines",
      mask: "lines",
      autoSplit: true,
      onSplit: (self) => {
        if (playedRef.current) {
          showFinal(self.lines);
          return;
        }
        // Hide only via JS, right before observing
        gsap.set(self.lines, { yPercent: 110 });

        if (alreadyPast() && mountDelay == null) {
          showFinal(self.lines);
          return;
        }

        if (mountDelay != null) {
          window.setTimeout(() => play(self.lines), mountDelay);
          return;
        }

        io?.disconnect();
        io = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            play(self.lines);
            io?.disconnect();
          },
          { rootMargin: "0px 0px -12% 0px", threshold: 0 }
        );
        io.observe(el);
      },
    });

    const unregister = registerReveal({
      el,
      played: () => playedRef.current,
      complete: () => {
        if (playedRef.current) return;
        const lines = (split as SplitText | null)?.lines ?? [];
        if (lines.length) showFinal(lines);
        else playedRef.current = true;
        tween?.progress(1);
        io?.disconnect();
      },
    });

    return () => {
      unregister();
      io?.disconnect();
      tween?.kill();
      split?.revert();
    };
  }, [ref, duration, stagger, ease, mountDelay]);
};
