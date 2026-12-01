import { isolateLatin } from "@/lib/bidi";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { ASSETS } from "@/lib/constants";
import { useLineReveal } from "@/motion/useLineReveal";
import { useFadeUp } from "@/motion/useFadeUp";
import { useClipReveal } from "@/motion/useClipReveal";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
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
  eyebrow: { en: "MY COACHING APP", ar: "تطبيق التدريب ديالي", fr: "MON APP DE COACHING" },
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
  cardTitle: { en: "MY APP", ar: "التطبيق ديالي", fr: "MON APP" },
} as const;

const CYCLE_MS = 2800;

const AppPhonesSection = () => {
  const { language, isRTL } = useLanguage();
  const lang = language as "en" | "ar" | "fr";
  const titleRef = useRef<HTMLHeadingElement>(null);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const activeRef = useRef(0);
  const animatingRef = useRef(false);

  useLineReveal(titleRef);
  useFadeUp(leadRef);
  useClipReveal(cardRef);

  useEffect(() => {
    setReduced(prefersReducedMotion());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const goTo = (index: number, animate: boolean) => {
    const stack = stackRef.current;
    const nextIndex = ((index % SCREENS.length) + SCREENS.length) % SCREENS.length;
    if (!stack) {
      activeRef.current = nextIndex;
      setActive(nextIndex);
      return;
    }
    const screens = gsap.utils.toArray<HTMLElement>(stack.querySelectorAll("[data-screen]"));
    if (!screens.length) {
      activeRef.current = nextIndex;
      setActive(nextIndex);
      return;
    }

    const currentIndex = activeRef.current;
    if (nextIndex === currentIndex) return;

    if (!animate || prefersReducedMotion()) {
      screens.forEach((el, i) => {
        gsap.set(el, { yPercent: i === nextIndex ? 0 : 100, opacity: i === nextIndex ? 1 : 0 });
      });
      activeRef.current = nextIndex;
      setActive(nextIndex);
      return;
    }

    if (animatingRef.current) return;
    const current = screens[currentIndex];
    const next = screens[nextIndex];
    if (!current || !next) return;

    animatingRef.current = true;
    gsap.set(next, { yPercent: 100, opacity: 1 });
    gsap
      .timeline({
        onComplete: () => {
          screens.forEach((el, i) => {
            if (i === nextIndex) return;
            gsap.set(el, { yPercent: 100, opacity: 0 });
          });
          animatingRef.current = false;
        },
      })
      .to(current, { yPercent: -100, duration: 0.7, ease: "power3.inOut" }, 0)
      .to(next, { yPercent: 0, duration: 0.7, ease: "power3.inOut" }, 0);

    const img = next.querySelector("img");
    if (img) {
      gsap.fromTo(
        img,
        { objectPosition: "center top" },
        { objectPosition: "center center", duration: CYCLE_MS / 1000, ease: "none" }
      );
    }
    activeRef.current = nextIndex;
    setActive(nextIndex);
  };

  // Auto-advance screens; pills stay optional shortcuts
  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      if (paused || animatingRef.current) return;
      goTo(activeRef.current + 1, true);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, reduced]);

  useEffect(() => {
    registerGsap();
    const card = cardRef.current;
    const phone = phoneRef.current;
    if (!card || !phone || prefersReducedMotion()) {
      if (card) gsap.set(card, { opacity: 1, clearProps: "clipPath" });
      if (phone) gsap.set(phone, { opacity: 1, y: 0, clearProps: "yPercent" });
      return;
    }

    gsap.set(phone, { y: 40 });
    const enter = gsap.timeline({
      scrollTrigger: { trigger: card, start: "top 80%", once: true },
    });
    enter.to(phone, { y: 0, duration: 1.1, ease: "power3.out" }, 0.15);

    return () => {
      enter.scrollTrigger?.kill();
      enter.kill();
    };
  }, [reduced]);

  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    const screens = gsap.utils.toArray<HTMLElement>(stack.querySelectorAll("[data-screen]"));
    screens.forEach((el, i) => {
      gsap.set(el, { yPercent: i === 0 ? 0 : 100, opacity: i === 0 ? 1 : 0 });
    });
  }, []);

  return (
    <section
      id="app"
      data-nav-theme="dark"
      className="relative surface-ink border-t border-line-dark section-padding"
    >
      <div className="container-tight">
        <div
          className={cn(
            "grid gap-10 lg:gap-16 lg:grid-cols-2 items-center",
            isRTL && "lg:[&>*:first-child]:order-2"
          )}
        >
          {/* Text column */}
          <div className={cn("max-w-[490px]", isRTL && "text-right lg:mr-0 lg:ml-auto")}>
            <p className="eyebrow text-crimson-ui mb-4">{copy.eyebrow[lang]}</p>
            <h2 ref={titleRef} className="text-display-xl text-paper">
              {copy.title[lang]}
            </h2>
            <p
              ref={leadRef}
              className="mt-5 text-body-l text-paper/85 max-w-[490px]"
              style={{ lineHeight: 2 }}
            >
              {copy.lead[lang]}
            </p>

            <div
              className={cn(
                "mt-6 hidden lg:flex flex-wrap gap-2",
                isRTL && "justify-end"
              )}
            >
              {SCREENS.map((screen, i) => (
                <button
                  key={screen.src}
                  type="button"
                  onClick={() => goTo(i, !reduced)}
                  className={cn(
                    "font-label text-[12px] uppercase tracking-[0.08em] px-3 py-2 rounded-pill border transition-colors",
                    active === i
                      ? "bg-paper text-ink border-paper"
                      : "text-paper/55 border-paper/20 hover:text-paper/85"
                  )}
                >
                  {screen.label[lang]}
                </button>
              ))}
            </div>
          </div>

          {/* App card */}
          <div className={cn("w-full flex", isRTL ? "lg:justify-start" : "lg:justify-end")}>
            <div
              ref={cardRef}
              className="relative w-full max-w-[466px] mx-auto lg:mx-0 overflow-hidden [container-type:inline-size]"
              style={{
                aspectRatio: "466 / 600",
                borderRadius: 16,
                background: "var(--crimson)",
              }}
              onPointerEnter={() => setPaused(true)}
              onPointerLeave={() => setPaused(false)}
            >
              {/* grain */}
              <div
                className="pointer-events-none absolute inset-0 z-[1] opacity-25 mix-blend-overlay"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
                }}
                aria-hidden
              />

              <p
                className="absolute inset-x-0 z-[2] text-center text-paper pointer-events-none"
                style={{
                  top: "8%",
                  fontFamily: "var(--font-display)",
                  fontWeight: 900,
                  fontSize: "clamp(28px, 15cqw, 72px)",
                  lineHeight: 0.9,
                  letterSpacing: "0.02em",
                  textTransform: "uppercase",
                }}
              >
                {copy.cardTitle[lang]}
              </p>

              {/* Phone — fully inside the card (no bottom crop) */}
              <div
                ref={phoneRef}
                className="absolute z-[3] left-1/2 -translate-x-1/2"
                style={{
                  top: "22%",
                  width: "46%",
                  aspectRatio: "9 / 19.2",
                }}
                dir="ltr"
              >
                <div
                  className="relative h-full w-full bg-ink overflow-hidden"
                  style={{
                    borderRadius: 36,
                    padding: 8,
                    boxShadow: "0 18px 44px rgba(0,0,0,0.4)",
                  }}
                >
                  <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 h-[18px] w-[78px] rounded-full bg-ink" />
                  <div
                    ref={stackRef}
                    className="relative h-full w-full overflow-hidden bg-ink rounded-[28px]"
                  >
                    {SCREENS.map((screen, i) => (
                      <div
                        key={screen.src}
                        data-screen
                        className="absolute inset-0"
                        style={{ opacity: i === 0 ? 1 : 0 }}
                      >
                        <img
                          src={`${screen.src}?v=7`}
                          alt={screen.label[lang]}
                          className="h-full w-full object-cover object-top"
                          draggable={false}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile pills under card */}
        <div
          className={cn(
            "mt-6 flex lg:hidden flex-wrap gap-2",
            isRTL ? "justify-end" : "justify-start"
          )}
        >
          {SCREENS.map((screen, i) => (
            <button
              key={screen.src + "-m"}
              type="button"
              onClick={() => goTo(i, !reduced)}
              className={cn(
                "font-label text-[12px] uppercase tracking-[0.08em] px-3 py-2 rounded-pill border transition-colors",
                active === i
                  ? "bg-paper text-ink border-paper"
                  : "text-paper/55 border-paper/20 hover:text-paper/85"
              )}
            >
              {screen.label[lang]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

export default AppPhonesSection;
