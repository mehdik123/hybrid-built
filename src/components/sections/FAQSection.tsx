import { useEffect, useRef, useState } from "react";
import { translations } from "@/lib/translations";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import SignatureMotif from "@/components/SignatureMotif";
import { useLineReveal } from "@/motion/useLineReveal";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const FAQSection = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.faq;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [open, setOpen] = useState(0);
  useLineReveal(titleRef);

  return (
    <section
      id="faq"
      data-nav-theme="light"
      className="surface-paper section-padding px-[clamp(1.25rem,4vw,3.5rem)]"
    >
      <div className="container-tight grid lg:grid-cols-[0.9fr_1.2fr] gap-10 lg:gap-16 items-start">
        <div className={cn("lg:sticky lg:top-28", isRTL && "text-right")}>
          <h2 key={language} ref={titleRef} className="text-display-xl text-ink">
            {translations.ui.faqHeading[language]}
          </h2>
          <p className="text-lead mt-4 mb-6">{t.title[language]}</p>
          <SignatureMotif />
        </div>

        <div className="flex flex-col gap-2.5">
          {t.items.map((faq, index) => (
            <FaqRow
              key={index}
              open={open === index}
              onToggle={() => setOpen(open === index ? -1 : index)}
              question={faq.question[language]}
              answer={faq.answer[language]}
              isRTL={isRTL}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

const FaqRow = ({
  open,
  onToggle,
  question,
  answer,
  isRTL,
}: {
  open: boolean;
  onToggle: () => void;
  question: string;
  answer: string;
  isRTL: boolean;
}) => {
  const bodyRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const body = bodyRef.current;
    const icon = iconRef.current;
    if (!body) return;

    gsap.to(icon, {
      rotate: open ? 45 : 0,
      duration: 0.35,
      ease: "power3.inOut",
    });

    if (prefersReducedMotion()) {
      body.style.height = open ? "auto" : "0px";
      body.style.opacity = open ? "1" : "0";
      return;
    }

    if (open) {
      gsap.fromTo(
        body,
        { height: 0, opacity: 0, y: 10 },
        { height: "auto", opacity: 1, y: 0, duration: 0.5, ease: "power3.inOut" }
      );
    } else {
      gsap.to(body, { height: 0, opacity: 0, y: 10, duration: 0.4, ease: "power3.inOut" });
    }
  }, [open]);

  return (
    <div className="rounded-media bg-white border border-line-light overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "w-full flex items-center justify-between gap-4 px-5 py-4 text-ink text-display-m normal-case tracking-normal text-left",
          isRTL && "flex-row-reverse text-right"
        )}
      >
        <span className="text-[clamp(16px,1.6vw,22px)] font-display uppercase leading-tight">
          {question}
        </span>
        <span ref={iconRef} className="text-2xl leading-none text-ink shrink-0" aria-hidden>
          +
        </span>
      </button>
      <div ref={bodyRef} className="h-0 overflow-hidden opacity-0">
        <p className={cn("px-5 pb-5 text-body-s text-ink/65", isRTL && "text-right")}>{answer}</p>
      </div>
    </div>
  );
};

export default FAQSection;
