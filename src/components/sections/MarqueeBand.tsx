import { useRef } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { useMarquee } from "@/motion/useMarquee";
import { cn } from "@/lib/utils";

const LINE = {
  en: "BUILT FOR LIFE, NOT FOR THE MIRROR",
  fr: "FAIT POUR LA VIE, PAS POUR LE MIROIR",
  ar: "مبني للحياة، ماشي للمراية",
} as const;

const MarqueeBand = () => {
  const { language, isRTL } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  useMarquee(ref, { speed: 40 });

  const text = LINE[language];
  const items = Array.from({ length: 8 }, (_, i) => i);

  return (
    <section
      ref={ref}
      data-nav-theme="dark"
      className="surface-ink border-y border-line-dark overflow-hidden [contain:layout_paint] py-8 md:py-10"
      aria-label={text}
    >
      <div
        data-marquee-track
        className={cn("flex w-max items-center gap-8", isRTL && "flex-row-reverse")}
      >
        {items.map((i) => (
          <span key={i} className="flex items-center gap-8 shrink-0">
            <span className="text-marquee text-paper whitespace-nowrap">{text}</span>
            <span className="h-[3px] w-10 bg-paper/40 shrink-0" aria-hidden />
          </span>
        ))}
      </div>
    </section>
  );
};

export default MarqueeBand;
