import { useEffect, useRef } from "react";
import { Instagram } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { translations } from "@/lib/translations";
import { BRAND_NAME, IG_DM_URL, IG_PROFILE_URL } from "@/lib/constants";
import PillButton from "@/components/PillButton";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { useMotionMode } from "@/hooks/useMotionMode";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const motionLabel = {
  en: { on: "Reduce motion", off: "Full motion" },
  fr: { on: "Réduire les animations", off: "Animations complètes" },
  ar: { on: "قلل الحركة", off: "الحركة كاملة" },
} as const;

const Footer = () => {
  const { language, isRTL } = useLanguage();
  const t = translations.footer;
  const { scrollTo } = useSmoothScroll();
  const { reduced, toggleMotionMode } = useMotionMode();
  const streakRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    registerGsap();
    const el = streakRef.current;
    if (!el || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      el,
      { clipPath: "inset(0 100% 0 0)" },
      {
        clipPath: "inset(0 0% 0 0)",
        duration: 1.4,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
      }
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [reduced]);

  const label = reduced ? motionLabel[language].off : motionLabel[language].on;

  return (
    <footer
      data-nav-theme="dark"
      className="surface-footer relative overflow-hidden pt-0 md:pt-2 pb-10 px-[clamp(1.25rem,4vw,3.5rem)] border-t border-line-dark -mt-8 md:-mt-12"
    >
      <svg
        ref={streakRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
        viewBox="0 0 1200 400"
        preserveAspectRatio="none"
        aria-hidden
      >
        <defs>
          <linearGradient id="streak" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(231,230,226,0)" />
            <stop offset="70%" stopColor="rgba(231,230,226,0.18)" />
            <stop offset="100%" stopColor="rgba(231,230,226,0.25)" />
          </linearGradient>
        </defs>
        <path d="M40 360 L980 40" stroke="url(#streak)" strokeWidth="1.5" fill="none" />
        <g transform="translate(980 40)">
          {Array.from({ length: 8 }).map((_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <line
                key={i}
                x1={0}
                y1={0}
                x2={Math.cos(a) * 28}
                y2={Math.sin(a) * 28}
                stroke="rgba(231,230,226,0.35)"
                strokeWidth="1"
              />
            );
          })}
        </g>
      </svg>

      <div className="container-tight relative z-10">
        <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12", isRTL && "md:flex-row-reverse")}>
          <PillButton href={IG_DM_URL} label={language === "en" ? "Apply for coaching" : language === "fr" ? "Postuler au coaching" : "بدا معايا"} target="_blank" rel="noopener noreferrer" />
          <button
            type="button"
            onClick={() => scrollTo(0, { duration: 1.4 })}
            className="h-14 w-14 rounded-full border border-paper/40 text-paper font-label text-[10px] uppercase tracking-wider self-start md:self-auto transition-colors hover:bg-paper hover:text-ink"
            aria-label={translations.ui.backToTop[language]}
          >
            {translations.ui.top[language]}
          </button>
        </div>

        <div className={cn("text-center", isRTL && "rtl")}>
          <h3 className="text-display-m text-paper mb-6">
            {t.title1[language]}{" "}
            <span className="text-crimson-ui">{t.title2[language]}</span>
          </h3>
          <p className="text-lead mb-8 mx-auto">
            {language === "en"
              ? "Questions? DM me anytime."
              : language === "fr"
                ? "Des questions? Envoie-moi un DM."
                : "عندك سؤال؟ صيفط ليا DM."}
          </p>

          <div className={cn("flex justify-center gap-3 mb-8", isRTL && "flex-row-reverse")}>
            <a
              href={IG_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 w-11 rounded-full border border-paper/25 text-paper flex items-center justify-center hover:bg-paper hover:text-ink transition-colors"
              aria-label="Instagram"
            >
              <Instagram className="h-4 w-4" />
            </a>
          </div>

          <button
            type="button"
            onClick={() => toggleMotionMode()}
            className="mb-8 font-label text-[11px] uppercase tracking-[0.12em] text-paper/55 underline-offset-4 hover:text-paper hover:underline"
            aria-pressed={reduced}
          >
            {label}
          </button>

          <p className="font-label text-[11px] uppercase tracking-[0.14em] text-paper/40">
            © 2026 {BRAND_NAME}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
