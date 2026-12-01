import { useEffect, useRef } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const STATS = [
  {
    value: 534,
    decimals: 0,
    suffix: "K",
    label: { en: "INSTAGRAM", ar: "INSTAGRAM", fr: "INSTAGRAM" },
  },
  {
    value: 267.7,
    decimals: 1,
    suffix: "K",
    label: { en: "TIKTOK", ar: "TIKTOK", fr: "TIKTOK" },
  },
  {
    value: 3.6,
    decimals: 1,
    suffix: "K",
    label: { en: "COACHING", ar: "COACHING", fr: "COACHING" },
  },
];

const StatsCards = () => {
  const { language, isRTL } = useLanguage();
  const rootRef = useRef<HTMLElement>(null);

  return (
    <section
      ref={rootRef}
      data-nav-theme="dark"
      className="surface-ink border-t border-line-dark"
    >
      <div className="container-tight px-[clamp(1.25rem,4vw,3.5rem)] py-[80px] md:py-[90px]">
        <div
          className={cn(
            "grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-6 items-center text-center",
            isRTL && "sm:[direction:rtl]"
          )}
        >
          {STATS.map((stat) => (
            <StatNumber key={stat.label.en} {...stat} language={language} />
          ))}
        </div>
      </div>
    </section>
  );
};

const StatNumber = ({
  value,
  decimals,
  suffix,
  label,
  language,
}: (typeof STATS)[number] & { language: "en" | "ar" | "fr" }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = numRef.current;
    const wrap = wrapRef.current;
    if (!el || !wrap) return;
    if (prefersReducedMotion()) {
      el.textContent = `${value.toFixed(decimals)}${suffix}`;
      return;
    }
    const obj = { n: 0 };
    const tween = gsap.to(obj, {
      n: value,
      duration: 1.6,
      ease: "power2.out",
      scrollTrigger: { trigger: wrap, start: "top 85%", once: true },
      onUpdate: () => {
        el.textContent = `${obj.n.toFixed(decimals)}${suffix}`;
      },
    });
    return () => {
      tween.kill();
    };
  }, [value, decimals, suffix]);

  return (
    <div ref={wrapRef} className="text-paper">
      <p className="font-display text-[clamp(40px,5vw,72px)] leading-none tracking-[0.02em]">
        <span ref={numRef}>0{suffix}</span>
      </p>
      <p
        className="mt-3 uppercase"
        style={{
          fontFamily: "var(--font-label)",
          fontSize: 12,
          fontWeight: 500,
          letterSpacing: "0.1em",
          color: "rgba(245, 240, 232, 0.7)",
        }}
      >
        {label[language]}
      </p>
    </div>
  );
};

export default StatsCards;
