import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { translations } from "@/lib/translations";
import { IG_DM_URL } from "@/lib/constants";
import PillButton from "@/components/PillButton";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { cn } from "@/lib/utils";

const StickyDMButton = () => {
  const [isVisible, setIsVisible] = useState(false);
  const { language, isRTL } = useLanguage();
  const t = translations.sticky;
  const { scrollTo } = useSmoothScroll();

  const productsLabel =
    language === "en" ? "Products" : language === "fr" ? "Produits" : "Products";

  useEffect(() => {
    const onScroll = () => setIsVisible(window.scrollY > 500);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={cn(
        "fixed bottom-4 left-0 right-0 z-50 px-4 md:hidden pointer-events-none transition-all duration-300",
        isVisible ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0"
      )}
      aria-hidden={!isVisible}
    >
      <div
        className={cn(
          "max-w-md mx-auto pointer-events-auto flex gap-2",
          isRTL && "flex-row-reverse"
        )}
      >
        <button
          type="button"
          onClick={() => scrollTo("#products", { duration: 1.2 })}
          className="btn-pill btn-pill--glass !py-2.5 !px-4 !text-[11px] shrink-0"
          tabIndex={isVisible ? 0 : -1}
        >
          <span className="btn-pill__label">
            <span>{productsLabel}</span>
            <span aria-hidden="true">{productsLabel}</span>
          </span>
        </button>
        <PillButton
          href={IG_DM_URL}
          label={t.apply[language]}
          variant="glass"
          className="flex-1 justify-center !bg-crimson !border-crimson !text-paper"
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={isVisible ? 0 : -1}
        />
      </div>
    </div>
  );
};

export default StickyDMButton;
