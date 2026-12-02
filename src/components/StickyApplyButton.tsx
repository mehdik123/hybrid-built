import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { translations } from "@/lib/translations";
import { IG_DM_URL } from "@/lib/constants";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import PillButton from "@/components/PillButton";

/**
 * Mobile-only bottom bar: Apply (primary) + Products (secondary).
 * Hidden over hero, final CTA, footer; hides on scroll down / shows on scroll up.
 */
const StickyApplyButton = () => {
  const { language, isRTL } = useLanguage();
  const t = translations.sticky;
  const { scrollTo, lenis, enabled, getDirection } = useSmoothScroll();
  const barRef = useRef<HTMLDivElement>(null);
  const shownRef = useRef(false);
  const [interactive, setInteractive] = useState(false);

  const productsLabel = t.products[language];
  const applyLabel = t.apply[language];

  useEffect(() => {
    registerGsap();

    const zoneOk = () => {
      const y = window.scrollY;
      // Hidden for as long as any part of the hero (headline + CTA) is on screen
      const heroEl = document.querySelector<HTMLElement>("section.hx");
      const nearTop = heroEl ? heroEl.getBoundingClientRect().bottom > 80 : y < window.innerHeight * 0.95;
      const finalEl = document.querySelector<HTMLElement>("#final-cta");
      const footerEl = document.querySelector("footer");
      const storyEl = document.querySelector<HTMLElement>("#video-testimonial");
      const overStory = storyEl
        ? (() => {
            const r = storyEl.getBoundingClientRect();
            return r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5;
          })()
        : false;
      const overFinal = finalEl
        ? (() => {
            const r = finalEl.getBoundingClientRect();
            return r.top < window.innerHeight && r.bottom > 40;
          })()
        : false;
      const overFooter = footerEl
        ? footerEl.getBoundingClientRect().top < window.innerHeight - 40
        : false;
      return !nearTop && !overFinal && !overFooter && !overStory;
    };

    let lastY = window.scrollY;
    let ticking = false;

    const applyShown = (next: boolean) => {
      if (shownRef.current === next) return;
      shownRef.current = next;
      setInteractive(next);
      const bar = barRef.current;
      if (!bar) return;
      if (prefersReducedMotion()) {
        gsap.set(bar, { yPercent: next ? 0 : 110, opacity: next ? 1 : 0 });
        return;
      }
      gsap.to(bar, {
        yPercent: next ? 0 : 110,
        opacity: next ? 1 : 0,
        duration: 0.3,
        ease: "power3.out",
        overwrite: true,
      });
    };

    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const ok = zoneOk();
        const y = enabled && lenis ? lenis.scroll : window.scrollY;
        const dir = enabled ? getDirection() : y > lastY ? 1 : y < lastY ? -1 : 0;
        lastY = y;

        if (!ok) applyShown(false);
        else if (dir > 0 && y > 80) applyShown(false);
        else if (dir < 0) applyShown(true);
        else if (ok && !shownRef.current) applyShown(true);

        ticking = false;
      });
    };

    applyShown(false);

    let unsub: (() => void) | undefined;
    if (enabled && lenis) unsub = lenis.on("scroll", onScroll);
    else window.addEventListener("scroll", onScroll, { passive: true });

    const main = document.querySelector("main");
    if (main) main.classList.add("has-mobile-bottom-bar");

    return () => {
      unsub?.();
      window.removeEventListener("scroll", onScroll);
      main?.classList.remove("has-mobile-bottom-bar");
    };
  }, [enabled, lenis, getDirection]);

  return (
    <div
      ref={barRef}
      className="fixed inset-x-0 bottom-0 z-50 md:hidden pointer-events-none"
      style={{ transform: "translateY(110%)", opacity: 0 }}
      aria-hidden={!interactive}
    >
      <div
        className={cn(
          "pointer-events-auto border-t border-paper/10 bg-ink/96 px-4 pt-3",
          "flex items-center gap-3",
          isRTL && "flex-row-reverse"
        )}
        style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}
      >
        <PillButton
          href={IG_DM_URL}
          label={applyLabel}
          magnetic={false}
          className="flex-1 justify-center"
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={interactive ? 0 : -1}
        />
        <button
          type="button"
          onClick={() => scrollTo("#products", { duration: 1.2 })}
          className="shrink-0 font-label text-[12px] uppercase tracking-[0.12em] text-paper/80 px-2 py-3"
          tabIndex={interactive ? 0 : -1}
        >
          {productsLabel}
        </button>
      </div>
    </div>
  );
};

export default StickyApplyButton;
