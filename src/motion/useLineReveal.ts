import { useLayoutEffect, useRef, type RefObject } from "react";
import { useLanguage } from "@/contexts/AppContext";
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
 *
 * Below-the-fold headings are NOT split on initial mount — they stay plain text until they come
 * within 250px of the viewport, eliminating 8 synchronous SplitText layout passes during load.
 * If already on screen or above when observed → left plain & visible immediately.
 *
 * Language switches: the target element carries key={language}, so React mounts a fresh node and
 * this effect re-runs on it. The split is reverted in the cleanup (before the old node goes), and a
 * heading that has already been revealed stays plain, visible text with no animation.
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
  const { language } = useLanguage();
  const playedRef = useRef(false);

  useLayoutEffect(() => {
    registerGsap();
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion() || playedRef.current) {
      playedRef.current = true;
      return;
    }

    let split: SplitText | null = null;
    let tween: gsap.core.Tween | null = null;
    let prepIo: IntersectionObserver | null = null;
    let revealIo: IntersectionObserver | null = null;
    let mountTimer: number | null = null;

    const showFinal = (lines: Element[]) => {
      if (lines.length) gsap.set(lines, { yPercent: 0, clearProps: "transform" });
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

    const armSplit = () => {
      if (playedRef.current || split) return;
      split = SplitText.create(el, {
        type: "lines",
        mask: "lines",
        autoSplit: false,
      });
      const lines = split.lines;
      if (!lines.length) {
        playedRef.current = true;
        return;
      }
      if (mountDelay != null) {
        gsap.set(lines, { yPercent: 110 });
        mountTimer = window.setTimeout(() => play(lines), mountDelay);
        return;
      }
      gsap.set(lines, { yPercent: 110 });
      revealIo = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting && entry.boundingClientRect.top >= window.innerHeight) return;
          play(lines);
          revealIo?.disconnect();
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0 }
      );
      revealIo.observe(el);
    };

    if (mountDelay != null) {
      armSplit();
    } else {
      // Wait until the heading is within 250px of the viewport before splitting DOM lines.
      prepIo = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting && entry.boundingClientRect.top >= window.innerHeight + 250) {
            return;
          }
          prepIo?.disconnect();
          // Already on screen or scrolled past -> stay plain and visible, no split needed.
          if (entry.boundingClientRect.top < window.innerHeight * 0.92) {
            playedRef.current = true;
            return;
          }
          armSplit();
        },
        { rootMargin: "0px 0px 250px 0px", threshold: 0 }
      );
      prepIo.observe(el);
    }

    const unregister = registerReveal({
      el,
      played: () => playedRef.current,
      complete: () => {
        if (playedRef.current) return;
        const lines = split?.lines ?? [];
        showFinal(lines);
        tween?.progress(1);
        prepIo?.disconnect();
        revealIo?.disconnect();
      },
    });

    return () => {
      unregister();
      prepIo?.disconnect();
      revealIo?.disconnect();
      if (mountTimer != null) window.clearTimeout(mountTimer);
      tween?.kill();
      split?.revert();
    };
  }, [ref, language, duration, stagger, ease, mountDelay]);
};
