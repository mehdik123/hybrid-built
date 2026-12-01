import { useEffect, useState, type RefObject } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import type { SurfaceTheme } from "@/lib/tokens";

/**
 * Hide nav on scroll down, show on scroll up.
 * Sync nav + grain surface from [data-nav-theme] sections.
 */
export const useNavChrome = (headerRef: RefObject<HTMLElement | null>) => {
  const { lenis, enabled, getDirection } = useSmoothScroll();
  const [theme, setTheme] = useState<SurfaceTheme>("dark");
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    registerGsap();
    const header = headerRef.current;
    if (!header) return;

    if (prefersReducedMotion()) {
      gsap.set(header, { yPercent: 0 });
      return;
    }

    let lastY = window.scrollY;
    let ticking = false;

    const applyHide = (shouldHide: boolean) => {
      setHidden(shouldHide);
      gsap.to(header, {
        yPercent: shouldHide ? -120 : 0,
        duration: 0.5,
        ease: "power3.out",
        overwrite: true,
      });
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = enabled && lenis ? lenis.scroll : window.scrollY;
        const dir = enabled ? getDirection() : y > lastY ? 1 : y < lastY ? -1 : 0;

        if (y < 48) {
          applyHide(false);
        } else if (dir > 0 && y > 80) {
          applyHide(true);
        } else if (dir < 0) {
          applyHide(false);
        }

        lastY = y;
        ticking = false;
      });
    };

    let unsubscribe: (() => void) | undefined;
    if (enabled && lenis) {
      unsubscribe = lenis.on("scroll", onScroll);
    } else {
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    return () => {
      unsubscribe?.();
      window.removeEventListener("scroll", onScroll);
    };
  }, [headerRef, lenis, enabled, getDirection]);

  useEffect(() => {
    registerGsap();
    const triggers: ScrollTrigger[] = [];

    const bind = () => {
      triggers.forEach((t) => t.kill());
      triggers.length = 0;

      const sections = gsap.utils.toArray<HTMLElement>("[data-nav-theme]");
      sections.forEach((section) => {
        const next = (section.dataset.navTheme || "dark") as SurfaceTheme;
        const st = ScrollTrigger.create({
          trigger: section,
          start: "top 64",
          end: "bottom 64",
          onToggle: (self) => {
            if (!self.isActive) return;
            setTheme(next);
            document.documentElement.dataset.surface = next === "red" ? "red" : next;
          },
          onEnter: () => {
            setTheme(next);
            document.documentElement.dataset.surface = next === "red" ? "red" : next;
          },
          onEnterBack: () => {
            setTheme(next);
            document.documentElement.dataset.surface = next === "red" ? "red" : next;
          },
        });
        triggers.push(st);
      });

      ScrollTrigger.refresh();
    };

    bind();
    // Lazy sections mount after Suspense — refresh a few times.
    const t1 = window.setTimeout(bind, 400);
    const t2 = window.setTimeout(bind, 1200);
    const t3 = window.setTimeout(bind, 2400);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      triggers.forEach((t) => t.kill());
    };
  }, []);

  return { theme, hidden };
};
