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
      className="surface-ink border-t border-line-dark section-padding"
    >
      <div className="container-tight">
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
  const doneRef = useRef(false);

  // The number span carries key={language}: a language switch mounts a fresh node. If the count
  // already ran, the new node shows the final value with no animation.
  useEffect(() => {
    const el = numRef.current;
    const wrap = wrapRef.current;
    if (!el || !wrap) return;
    const final = `${value.toFixed(decimals)}${suffix}`;
    if (prefersReducedMotion() || doneRef.current) {
      el.textContent = final;
      doneRef.current = true;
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
      onComplete: () => {
        doneRef.current = true;
      },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [value, decimals, suffix, language]);

  return (
    <div ref={wrapRef} className="text-paper">
      <p className="font-display text-[clamp(40px,5vw,72px)] leading-none tracking-[0.02em]">
        <span key={language} ref={numRef}>{doneRef.current ? `${value.toFixed(decimals)}${suffix}` : `0${suffix}`}</span>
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
