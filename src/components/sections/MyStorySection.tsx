import { useEffect, useRef } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { translations } from "@/lib/translations";
import { ASSETS } from "@/lib/constants";
import SmartImage from "@/components/SmartImage";
import { useFadeUp } from "@/motion/useFadeUp";
import { useLineReveal } from "@/motion/useLineReveal";
import {
  gsap,
  prefersReducedMotion,
  isMobileViewport,
} from "@/lib/gsap";
import { cn } from "@/lib/utils";

const MyStorySection = () => {
  const { language, isRTL } = useLanguage();
  const about = translations.about;
  const rootRef = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLParagraphElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useFadeUp(copyRef);
  useLineReveal(titleRef);

  useEffect(() => {
    const root = rootRef.current;
    const name = nameRef.current;
    if (!root || !name || prefersReducedMotion() || isMobileViewport()) return;

    const tween = gsap.fromTo(
      name,
      { yPercent: 20 },
      {
        yPercent: 0,
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top bottom",
          end: "center center",
          scrub: true,
        },
      }
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <section
      ref={rootRef}
      data-nav-theme="red"
      className="surface-crimson relative overflow-hidden pt-16 md:pt-20 pb-[clamp(4.5rem,16vw,9rem)] px-[clamp(1.25rem,4vw,3.5rem)]"
    >
      <p
        ref={nameRef}
        className="pointer-events-none absolute left-0 right-0 text-center text-ink select-none z-0"
        style={{
          bottom: "-0.18em",
          fontFamily: "var(--font-display)",
          fontWeight: 900,
          fontSize: "clamp(56px, 22vw, 220px)",
          lineHeight: 0.85,
          textTransform: "uppercase",
        }}
        aria-hidden
      >
        MEHDI
      </p>

      <div className="container-tight relative z-[2] grid lg:grid-cols-2 gap-10 lg:gap-16 items-start lg:items-end">
        <div
          ref={portraitRef}
          className={cn(
            "media-card aspect-[4/5] overflow-hidden bg-ink/10 max-w-md w-full",
            isRTL && "lg:order-2"
          )}
        >
          <SmartImage
            src={ASSETS.storyPortrait}
            alt="El Mehdi Kamal"
            className="h-full w-full object-cover"
            width={800}
            height={1000}
          />
        </div>

        <div
          ref={copyRef}
          className={cn("relative z-[2] pb-8 lg:pb-16", isRTL ? "text-right lg:order-1" : "")}
        >
          <h2 ref={titleRef} className="text-display-l text-ink mb-5">
            {about.title1[language]} {about.title2[language]}
          </h2>
          <p className="text-body-l text-ink/85 text-col mb-3">{about.intro[language]}</p>
          <p className="text-body-l text-ink/85 text-col mb-6">{about.description1[language]}</p>
          <a
            href="#offer"
            className="group inline-flex font-label text-[12px] uppercase tracking-[0.14em] text-ink relative"
          >
            {language === "ar" ? "اقرأ المزيد" : language === "fr" ? "Lire la suite" : "Read more"}
            <span className="absolute left-0 -bottom-1 h-px w-full origin-left scale-x-0 bg-ink transition-transform duration-300 group-hover:scale-x-100" />
          </a>
        </div>
      </div>
    </section>
  );
};

export default MyStorySection;
