import { useRef } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { ASSETS } from "@/lib/constants";
import QuizCard from "@/components/QuizCard";
import SmartImage from "@/components/SmartImage";
import { useLineReveal } from "@/motion/useLineReveal";
import { cn } from "@/lib/utils";

const FinalCTASection = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.finalCta;
  const titleRef = useRef<HTMLHeadingElement>(null);
  useLineReveal(titleRef);

  return (
    <section
      id="final-cta"
      data-nav-theme="dark"
      className="relative"
    >
      <div className="h-1/2 absolute inset-x-0 top-0 surface-paper pointer-events-none" aria-hidden />
      <div className="h-1/2 absolute inset-x-0 bottom-0 surface-ink pointer-events-none" aria-hidden />

      <div className="relative py-12 md:py-14 px-[clamp(1.25rem,4vw,3.5rem)]">
        <div className="inset-frame relative mx-auto overflow-hidden min-h-[60vh] md:min-h-[65vh]">
          <SmartImage
            src={ASSETS.finalCtaPortrait}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            width={1600}
            height={1000}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />

          <div
            className={cn(
              "absolute inset-x-4 md:inset-x-8 bottom-6 md:bottom-10 z-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between",
              isRTL && "md:flex-row-reverse"
            )}
          >
            <h2 key={language} ref={titleRef} className="text-display-xl text-paper max-w-xl">
              {language === "en"
                ? "WAITING WILL NOT CHANGE YOUR PHYSIQUE."
                : language === "fr"
                  ? "ATTENDRE NE CHANGERA PAS TON PHYSIQUE."
                  : t.title[language]}
            </h2>
            <QuizCard className="md:max-w-[380px]" compact />
          </div>
        </div>
      </div>
    </section>
  );
};

export default FinalCTASection;
