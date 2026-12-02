import { isolateLatin } from "@/lib/bidi";
import { useEffect, useRef } from "react";
import { observeInView } from "@/motion/inView";
import { useLanguage } from "@/contexts/AppContext";
import { ASSETS } from "@/lib/constants";
import { useLineReveal } from "@/motion/useLineReveal";
import { useFadeUp } from "@/motion/useFadeUp";
import { useClipReveal } from "@/motion/useClipReveal";
import { useMotionMode } from "@/hooks/useMotionMode";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const SCREENS = [
  { src: ASSETS.appHome, label: { en: "Home", ar: "الرئيسية", fr: "Accueil" } },
  { src: ASSETS.appTrain, label: { en: "Train", ar: "تدريب", fr: "Entraînement" } },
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

const PILL_CLASS =
  "font-label text-[12px] uppercase tracking-[0.08em] px-3 py-2 rounded-pill border transition-colors text-paper/55 border-paper/20 hover:text-paper/85 data-[active=true]:bg-paper data-[active=true]:text-ink data-[active=true]:border-paper";

const AppPhonesSection = () => {
  const { language, isRTL } = useLanguage();
  const lang = language as "en" | "ar" | "fr";
  const sectionRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionMode();
  const activeRef = useRef(0);
  const animatingRef = useRef(false);
  const hoverRef = useRef(false);
  const inViewRef = useRef(false);
  const cycleRef = useRef<gsap.core.Tween | null>(null);

  useLineReveal(titleRef);
  useFadeUp(leadRef);
  useClipReveal(cardRef);

  const markPills = (index: number) => {
    sectionRef.current?.querySelectorAll<HTMLElement>("[data-pill]").forEach((el) => {
      el.dataset.active = String(Number(el.dataset.pill) === index);
    });
  };

  const goTo = (index: number, animate: boolean) => {
    const stack = stackRef.current;
    const nextIndex = ((index % SCREENS.length) + SCREENS.length) % SCREENS.length;
    const currentIndex = activeRef.current;
    if (!stack || nextIndex === currentIndex) return;
    const screens = gsap.utils.toArray<HTMLElement>(stack.querySelectorAll("[data-screen]"));
    if (!screens.length) return;

    if (!animate || prefersReducedMotion()) {
      screens.forEach((el, i) => {
        gsap.set(el, { yPercent: i === nextIndex ? 0 : 100, opacity: i === nextIndex ? 1 : 0 });
      });
      activeRef.current = nextIndex;
      markPills(nextIndex);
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

    activeRef.current = nextIndex;
    markPills(nextIndex);
  };

  const syncCycle = () => {
    const cycle = cycleRef.current;
    if (!cycle) return;
    if (inViewRef.current && !hoverRef.current) cycle.resume();
    else cycle.pause();
  };

  // Auto-advance on the GSAP ticker; paused off screen and on hover
  useEffect(() => {
    const section = sectionRef.current;
    if (reduced || !section) return;
    const step = () => {
      goTo(activeRef.current + 1, true);
      cycleRef.current = gsap.delayedCall(CYCLE_MS / 1000, step);
      syncCycle();
    };
    cycleRef.current = gsap.delayedCall(CYCLE_MS / 1000, step);
    syncCycle();
    const disconnect = observeInView(section, (inView) => {
      inViewRef.current = inView;
      syncCycle();
    });
    return () => {
      disconnect();
      cycleRef.current?.kill();
      cycleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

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
      const on = i === activeRef.current;
      gsap.set(el, { yPercent: on ? 0 : 100, opacity: on ? 1 : 0 });
    });
    markPills(activeRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      ref={sectionRef}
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
            <p className="eyebrow text-paper/70 mb-4">{copy.eyebrow[lang]}</p>
            <h2 key={language} ref={titleRef} className="text-display-xl text-paper">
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
                  data-pill={i}
                  data-active={i === 0}
                  onClick={() => goTo(i, !reduced)}
                  className={PILL_CLASS}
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
              onPointerEnter={() => {
                hoverRef.current = true;
                syncCycle();
              }}
              onPointerLeave={() => {
                hoverRef.current = false;
                syncCycle();
              }}
            >
              {/* static grain under the phone */}
              <div
                className="pointer-events-none absolute inset-0 z-[1] opacity-[0.14]"
                style={{ backgroundImage: "url(/grain.png)", backgroundSize: "256px 256px" }}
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

              {/* Phone — top at 34%; bottom ~15–20% cropped by card edge */}
              <div
                ref={phoneRef}
                className="absolute z-[3] left-1/2 -translate-x-1/2"
                style={{
                  top: "34%",
                  width: "50%",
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
                    data-phone-screen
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
                          src={screen.src}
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
              data-pill={i}
              data-active={i === 0}
              onClick={() => goTo(i, !reduced)}
              className={PILL_CLASS}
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
