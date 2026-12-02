import { useEffect } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { translations } from "@/lib/translations";
import { IG_DM_URL } from "@/lib/constants";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { cn } from "@/lib/utils";
import PillButton from "@/components/PillButton";

/**
 * Mobile-only bottom bar: Apply (primary) + Products (secondary).
 * Always visible on mobile; it never hides on scroll or over a section.
 */
const StickyApplyButton = () => {
  const { language, isRTL } = useLanguage();
  const t = translations.sticky;
  const { scrollTo } = useSmoothScroll();

  const productsLabel = t.products[language];
  const applyLabel = t.apply[language];

  // Reserves the bar's height at the bottom of <main> (see index.css)
  useEffect(() => {
    const main = document.querySelector("main");
    main?.classList.add("has-mobile-bottom-bar");
    return () => main?.classList.remove("has-mobile-bottom-bar");
  }, []);

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 md:hidden">
      <div
        className={cn(
          "border-t border-paper/10 bg-ink/95 px-4 pt-3",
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
        />
        <button
          type="button"
          onClick={() => scrollTo("#products", { duration: 1.2 })}
          className="shrink-0 font-label text-[12px] uppercase tracking-[0.12em] text-paper/80 px-2 py-3"
        >
          {productsLabel}
        </button>
      </div>
    </div>
  );
};

export default StickyApplyButton;
