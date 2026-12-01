import { isolateLatin } from "@/lib/bidi";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { ASSETS } from "@/lib/constants";
import { useLineReveal } from "@/motion/useLineReveal";
import { useFadeUp } from "@/motion/useFadeUp";
import { useClipReveal } from "@/motion/useClipReveal";
import { getGsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const SCREENS = [
  { src: ASSETS.appHome, label: { en: "Home", ar: "الرئيسية", fr: "Accueil" } },
  { src: ASSETS.appTrain, label: { en: "Train", ar: "تدريب", fr: "Train" } },
  { src: ASSETS.appWarmup, label: { en: "Warm-up", ar: "إحماء", fr: "Échauffement" } },
  { src: ASSETS.appCardio, label: { en: "Cardio", ar: "كارديو", fr: "Cardio" } },
  { src: ASSETS.appNutrition, label: { en: "Nutrition", ar: "تغذية", fr: "Nutrition" } },
  { src: ASSETS.appWeight, label: { en: "Weight", ar: "الوزن", fr: "Poids" } },
  { src: ASSETS.appPhotos, label: { en: "Photos", ar: "الصور", fr: "Photos" } },
] as const;

const copy = {
  eyebrow: { en: "My coaching app", ar: "تطبيق التدريب ديالي", fr: "Mon app de coaching" },
  title: {
    en: "I COACH YOU. THE APP KEEPS IT ORGANISED.",
    ar: "كنوجهك أنا. والتطبيق كينظم.",
    fr: "JE TE COACH. L APP ORGANISE.",
  },
  lead: {
    en: "Private coaching in my app: training, meals, form checks, daily WhatsApp. You work with me, not a PDF and not a bot.",
    ar: isolateLatin(
      "أنا كنخدم معاك شخصياً: كنصاوب ليك البرنامج، كنراجع معاك فالتطبيق، كنرتب معاك الماكلة، كنصحح الحركة ديالك، وكنبقاو على تواصل كل يوم."
    ),
    fr: "Coaching privé dans mon app. Training clair, vrais repas, checks de forme, WhatsApp quotidien. Un coach. Un système.",
  },
} as const;

const AppPhonesSection = () => {
  const { language, isRTL } = useLanguage();
  const lang = language as "en" | "ar" | "fr";
  const rootRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const [active, setActive] = useState(0);

  useLineReveal(titleRef);
  useFadeUp(leadRef);

  useEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!root || !pin || !track) return;

    const { gsap, ScrollTrigger } = getGsap();
    const softMotion = prefersReducedMotion();

    const ctx = gsap.context(() => {
      const getTravel = () => Math.max(track.scrollWidth - window.innerWidth + 24, 1);

      gsap.set(track, { x: 0, force3D: true, clearProps: "" });

      const st = ScrollTrigger.create({
        trigger: pin,
        start: "top top",
        end: () => `+=${Math.max(getTravel() * 1.1, window.innerHeight * 1.2)}`,
        pin: true,
        scrub: softMotion ? 0.2 : 0.65,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefresh: () => {
          gsap.set(track, { x: 0, force3D: true });
        },
        onUpdate: (self) => {
          const travel = getTravel();
          gsap.set(track, { x: -travel * self.progress, force3D: true });

          const idx = Math.min(
            SCREENS.length - 1,
            Math.round(self.progress * (SCREENS.length - 1))
          );
          setActive(idx);

          if (softMotion) return;
          const center = window.innerWidth / 2;
          track.querySelectorAll<HTMLElement>("[data-phone]").forEach((phone) => {
            const r = phone.getBoundingClientRect();
            const c = r.left + r.width / 2;
            const t = Math.min(1, Math.abs(c - center) / (window.innerWidth * 0.4));
            const focus = 1 - t;
            phone.style.opacity = String(0.55 + focus * 0.45);
            const inner = phone.querySelector<HTMLElement>("[data-phone-inner]");
            if (inner) {
              inner.style.transform = `scale(${(0.94 + focus * 0.06).toFixed(3)})`;
            }
          });
        },
      });

      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener("load", refresh);
      const imgs = Array.from(track.querySelectorAll("img"));
      imgs.forEach((img) => img.addEventListener("load", refresh));
      const t1 = window.setTimeout(refresh, 120);
      const t2 = window.setTimeout(refresh, 700);

      return () => {
        window.removeEventListener("load", refresh);
        imgs.forEach((img) => img.removeEventListener("load", refresh));
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        st.kill();
      };
    }, root);

    return () => ctx.revert();
  }, [language]);

  const jumpTo = (index: number) => {
    setActive(index);
    const pin = pinRef.current;
    if (!pin) return;
    const { ScrollTrigger } = getGsap();
    const st = ScrollTrigger.getAll().find((s) => s.trigger === pin);
    if (!st) return;
    const progress = SCREENS.length <= 1 ? 0 : index / (SCREENS.length - 1);
    window.scrollTo({ top: st.start + (st.end - st.start) * progress, behavior: "smooth" });
  };

  return (
    <section
      id="app"
      ref={rootRef}
      data-nav-theme="dark"
      className="relative surface-ink border-t border-line-dark"
    >
      <div className="container-tight px-[clamp(1.25rem,4vw,3.5rem)] pt-12 md:pt-16 pb-6">
        <div className={cn("max-w-3xl", isRTL && "mr-0 ml-auto text-right")}>
          <p className="eyebrow text-crimson-ui mb-4">{copy.eyebrow[lang]}</p>
          <h2 ref={titleRef} className="text-display-xl text-paper">
            {copy.title[lang]}
          </h2>
          <p ref={leadRef} className="mt-4 text-body-l text-paper/65 text-col">
            {copy.lead[lang]}
          </p>
        </div>
      </div>

      {/*
        Force LTR on the pinned stage so Arabic does not flip flex geometry.
      */}
      <div ref={pinRef} className="relative surface-ink" dir="ltr">
        <div className="px-[clamp(1.25rem,4vw,3.5rem)] pb-3">
          <div className={cn("flex flex-wrap gap-2", isRTL ? "justify-end" : "justify-start")}>
            {SCREENS.map((screen, i) => (
              <button
                key={screen.src}
                type="button"
                onClick={() => jumpTo(i)}
                className={cn(
                  "font-label text-[10px] uppercase tracking-[0.14em] px-3 py-2 rounded-pill border transition-colors",
                  active === i
                    ? "bg-paper text-ink border-paper"
                    : "text-paper/50 border-paper/20 hover:text-paper/80"
                )}
              >
                {screen.label[lang]}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full overflow-hidden pt-3 pb-10 md:pb-14" dir="ltr">
          <div
            ref={trackRef}
            className="flex flex-row items-end gap-4 md:gap-5 px-5 md:px-10"
            style={{ width: "max-content", willChange: "transform" }}
          >
            {SCREENS.map((screen, i) => (
              <PhoneCard key={screen.src} screen={screen} lang={lang} index={i} />
            ))}
            <div className="shrink-0 w-[20vw] md:w-[24vw]" aria-hidden />
          </div>
        </div>
      </div>
    </section>
  );
};

const PhoneCard = ({
  screen,
  lang,
  index,
}: {
  screen: (typeof SCREENS)[number];
  lang: "en" | "ar" | "fr";
  index: number;
}) => {
  const clipRef = useRef<HTMLDivElement>(null);
  useClipReveal(clipRef);

  return (
    <figure
      data-phone
      className="phone-float relative shrink-0 h-[min(56vh,460px)] aspect-[9/19] select-none"
      style={{
        opacity: 0.85,
        ["--float-delay" as string]: `${(index % 3) * 0.45}s`,
        ["--float-duration" as string]: `${5.2 + (index % 3) * 0.55}s`,
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        ref={clipRef}
        data-phone-inner
        className="relative h-full w-full origin-center overflow-hidden rounded-[18px] border border-paper/20 bg-ink shadow-2xl shadow-black/50"
        style={{ transform: "scale(1)" }}
      >
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 h-2 w-10 rounded-full bg-ink z-20" />
        <img
          data-clip-inner
          src={`${screen.src}?v=7`}
          alt={screen.label[lang]}
          className="absolute inset-0 h-full w-full object-cover object-top pointer-events-none"
          loading="eager"
          decoding="async"
          draggable={false}
        />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink/95 via-ink/50 to-transparent pointer-events-none z-10" />
        <figcaption className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 font-label text-[9px] uppercase tracking-[0.16em] text-paper/90">
          {screen.label[lang]}
        </figcaption>
      </div>
    </figure>
  );
};

export default AppPhonesSection;
