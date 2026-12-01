import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { IG_DM_URL } from "@/lib/constants";
import PillButton from "@/components/PillButton";
import { useLineReveal } from "@/motion/useLineReveal";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const CoachingRows = () => {
  const { language, isRTL } = useLanguage();
  const offer = landing.offer;
  const process = landing.process;
  const [open, setOpen] = useState(0);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useLineReveal(titleRef);

  const accordionItems = process.steps.map((step) => ({
    title: `${step.num} ${step.title[language]}`,
    body: step.body[language],
    key: `p-${step.num}`,
  }));

  return (
    <section
      id="offer"
      data-nav-theme="dark"
      className="surface-ink border-t border-line-dark"
    >
      <div className="container-tight px-[clamp(1.25rem,4vw,3.5rem)] py-12 md:py-14 md:max-h-[900px]">
        <div className="grid lg:grid-cols-[0.9fr_1.2fr] gap-8 lg:gap-14 items-start">
          <div
            className={cn(
              "lg:sticky lg:top-28",
              isRTL && "text-right lg:order-2"
            )}
          >
            <p className="eyebrow text-paper/60 mb-4">{offer.eyebrow[language]}</p>
            <h2 ref={titleRef} className="text-display-xl text-paper">
              {offer.title[language]}
            </h2>
          </div>

          <div className={cn(isRTL && "lg:order-1")}>
            <div className="space-y-0 border-t border-line-dark">
              {accordionItems.map((item, i) => (
                <AccordionRow
                  key={item.key}
                  open={open === i}
                  onToggle={() => setOpen(open === i ? -1 : i)}
                  title={item.title}
                  body={item.body}
                  isRTL={isRTL}
                />
              ))}
            </div>

            <div className={cn("mt-8 flex", isRTL ? "justify-start lg:justify-end" : "justify-start")}>
              <PillButton
                href={IG_DM_URL}
                label={landing.hero.cta[language]}
                variant="glass"
                target="_blank"
                rel="noopener noreferrer"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const AccordionRow = ({
  title,
  body,
  open,
  onToggle,
  isRTL,
}: {
  title: string;
  body: string;
  open: boolean;
  onToggle: () => void;
  isRTL: boolean;
}) => {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      el.style.height = open ? "auto" : "0px";
      el.style.opacity = open ? "1" : "0";
      return;
    }
    if (open) {
      gsap.fromTo(
        el,
        { height: 0, opacity: 0 },
        { height: "auto", opacity: 1, duration: 0.45, ease: "power3.inOut" }
      );
    } else {
      gsap.to(el, { height: 0, opacity: 0, duration: 0.35, ease: "power3.inOut" });
    }
  }, [open]);

  return (
    <div className="border-b border-line-dark">
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "w-full py-3.5 flex items-center justify-between gap-4 text-paper font-label text-[12px] uppercase tracking-[0.08em]",
          isRTL && "flex-row-reverse text-right"
        )}
      >
        <span>{title}</span>
        <span className="text-crimson-ui text-lg leading-none">{open ? "-" : "+"}</span>
      </button>
      <div ref={contentRef} className="overflow-hidden h-0 opacity-0">
        <p className={cn("text-body-s text-paper/60 pb-4", isRTL && "text-right")}>{body}</p>
      </div>
    </div>
  );
};

export default CoachingRows;
