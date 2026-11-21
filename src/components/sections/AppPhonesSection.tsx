import { isolateLatin } from "@/lib/bidi";
import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { ASSETS } from "@/lib/constants";
import { getGsap, prefersReducedMotion } from "@/lib/gsap";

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
    en: "I coach you. The app keeps it organized.",
    ar: "أنا اللي كنوجهك، والتطبيق غير كيعاوننا ننظمو.",
    fr: "Coaching privé dans mon app.",
  },
  lead: {
    en: "Most coaches hand you a PDF and disappear. I write the plan and check in with you every day. The app is where you see training, meals, and progress in one place.",
    ar: isolateLatin(
      "الأغلبية ديال les coachs كيعطيوك PDF وكيخليوك بوحدك. أنا اللي كنقاد البرنامج وكنتابع معاك نهار بنهار. التطبيق غير بلاصة كتلقا فيها التمارين، الماكلة والتقدم ديالك."
    ),
    fr: "Une expérience fluide: on suit tes PRs, milestones, poids, photos hebdo, volume d’entraînement et progrès musculaire.",
  },
} as const;

const AppPhonesSection = () => {
  const { language, isRTL } = useLanguage();
  const lang = language as "en" | "ar" | "fr";
  const rootRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!root || !pin || !track) return;

    const { gsap, ScrollTrigger } = getGsap();
    const softMotion = prefersReducedMotion();

    const ctx = gsap.context(() => {
      // Pin stage is forced dir=ltr, so scrollWidth is stable in Arabic too.
      // Do not use getBoundingClientRect here — it shrinks while x is transforming.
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
          // Always scrub leftward in physical pixels — track is forced LTR.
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
    <section id="app" ref={rootRef} className="relative bg-ink border-t border-white/[0.08]">
      <div className="px-5 pt-8 pb-4 md:px-10 md:pt-12 lg:px-14">
        <div className={`max-w-3xl ${isRTL ? "mr-0 ml-auto text-right" : ""}`}>
          <p className="font-editorial text-[11px] uppercase tracking-[0.2em] text-red-br mb-2">
            {copy.eyebrow[lang]}
          </p>
          <h2
            className={`mega-type text-white ${
              lang === "ar"
                ? "text-[clamp(1.5rem,5vw,3rem)] leading-[1.2]"
                : "text-[clamp(2rem,5.5vw,4rem)]"
            }`}
          >
            {copy.title[lang]}
          </h2>
          <p className="mt-2 md:mt-3 font-editorial text-sm md:text-base text-white/55 leading-relaxed max-w-xl">
            {copy.lead[lang]}
          </p>
        </div>
      </div>

      {/*
        Force LTR on the whole pinned stage. Page dir=rtl otherwise flips flex
        geometry and leaves a large empty gap while the phones scrub.
      */}
      <div ref={pinRef} className="relative bg-ink" dir="ltr">
        <div className="px-5 md:px-10 lg:px-14 pb-2">
          <div
            className={`flex flex-wrap gap-2 ${isRTL ? "justify-end" : "justify-start"}`}
          >
            {SCREENS.map((screen, i) => (
              <button
                key={screen.src}
                type="button"
                onClick={() => jumpTo(i)}
                className={`font-editorial text-[10px] uppercase tracking-[0.16em] px-3 py-2 transition-colors ${
                  active === i
                    ? "text-white border border-red-br bg-red-br/10"
                    : "text-white/40 border border-white/10 hover:text-white/70"
                }`}
              >
                {screen.label[lang]}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full overflow-hidden pt-3 pb-8 md:pb-12" dir="ltr">
          <div
            ref={trackRef}
            className="flex flex-row items-end gap-4 md:gap-5 px-5 md:px-10"
            style={{ width: "max-content", willChange: "transform" }}
          >
            {SCREENS.map((screen, i) => (
              <figure
                key={screen.src}
                data-phone
                className="phone-float relative shrink-0 h-[min(56vh,460px)] aspect-[9/19] select-none"
                style={{
                  opacity: 0.85,
                  ["--float-delay" as string]: `${(i % 3) * 0.45}s`,
                  ["--float-duration" as string]: `${5.2 + (i % 3) * 0.55}s`,
                }}
                onContextMenu={(e) => e.preventDefault()}
              >
                <div
                  data-phone-inner
                  className="relative h-full w-full origin-center overflow-hidden border border-white/20 bg-black shadow-2xl shadow-black/50"
                  style={{ transform: "scale(1)" }}
                >
                  <div className="absolute top-1.5 left-1/2 -translate-x-1/2 h-2 w-10 rounded-full bg-black/90 z-20" />
                  <img
                    src={`${screen.src}?v=7`}
                    alt={screen.label[lang]}
                    className="absolute inset-0 h-full w-full object-cover object-top pointer-events-none"
                    loading="eager"
                    decoding="async"
                    draggable={false}
                  />
                  <div
                    className="absolute inset-0 z-10 pointer-events-none mix-blend-soft-light opacity-40"
                    style={{
                      background:
                        "radial-gradient(ellipse at 30% 20%, rgba(220,38,38,0.18), transparent 45%), linear-gradient(160deg, rgba(0,0,0,0.05), rgba(0,0,0,0.25))",
                    }}
                  />
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/95 via-black/50 to-transparent pointer-events-none z-10" />
                  <figcaption className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 font-editorial text-[9px] uppercase tracking-[0.16em] text-white/90">
                    {screen.label[lang]}
                  </figcaption>
                </div>
              </figure>
            ))}
            <div className="shrink-0 w-[20vw] md:w-[24vw]" aria-hidden />
          </div>
        </div>
      </div>
    </section>
  );
};

export default AppPhonesSection;
