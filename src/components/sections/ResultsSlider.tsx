import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { RESULTS_PAIR_ORDER, testimonialsMeta } from "@/content/testimonials";
import { useLineReveal } from "@/motion/useLineReveal";
import { horizontalLoop, type HorizontalLoopTimeline } from "@/motion/horizontalLoop";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import {
  gsap,
  prefersReducedMotion,
  isTouchDevice,
  registerGsap,
} from "@/lib/gsap";
import { cn } from "@/lib/utils";

const PHOTO_W = 240;
const PHOTO_H = 320;

const ResultsSlider = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.proof;
  const { getVelocity } = useSmoothScroll();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const loopRef = useRef<HorizontalLoopTimeline | null>(null);
  const [index, setIndex] = useState(0);
  const [reduced, setReduced] = useState(false);

  useLineReveal(titleRef);

  useEffect(() => {
    setReduced(prefersReducedMotion());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  // Entrance + wipe + loop (full motion only)
  useEffect(() => {
    registerGsap();
    const track = trackRef.current;
    const section = sectionRef.current;
    const cursor = cursorRef.current;
    if (!track || !section) return;

    const cards = gsap.utils.toArray<HTMLElement>(track.querySelectorAll("[data-card]"));
    if (!cards.length) return;

    const cleanups: Array<() => void> = [];

    if (prefersReducedMotion()) {
      gsap.set(cards, { opacity: 1, clearProps: "transform,clipPath" });
      cards.forEach((card) => {
        const after = card.querySelector<HTMLElement>("[data-after]");
        if (after) gsap.set(after, { clipPath: "inset(0 0% 0 0)" });
      });
      return;
    }

    // Entrance then start loop (loop owns xPercent; clear entrance x first)
    gsap.set(cards, {
      x: 140,
      rotation: 3,
      clipPath: "inset(0 0 0 100% round 16px)",
      opacity: 1,
    });

    let loopStarted = false;
    const startLoop = () => {
      if (loopStarted) return;
      loopStarted = true;
      gsap.set(cards, { clearProps: "x,rotation,clipPath" });

      cards.forEach((card) => {
        const after = card.querySelector<HTMLElement>("[data-after]");
        const wipeLine = card.querySelector<HTMLElement>("[data-wipe-line]");
        const beforeLabel = card.querySelector<HTMLElement>("[data-before-label]");
        const afterLabel = card.querySelector<HTMLElement>("[data-after-label]");
        if (!after) return;
        gsap.set(after, { clipPath: "inset(0 100% 0 0)" });
        gsap.set(wipeLine, { left: "0%" });
        gsap.set(beforeLabel, { opacity: 1 });
        gsap.set(afterLabel, { opacity: 0 });

        const wipe = gsap.timeline({
          scrollTrigger: { trigger: card, start: "top 70%", once: true },
        });
        wipe.to(after, { clipPath: "inset(0 0% 0 0)", duration: 0.9, ease: "power3.inOut" }, 0);
        wipe.to(wipeLine, { left: "100%", duration: 0.9, ease: "power3.inOut" }, 0);
        wipe.to(beforeLabel, { opacity: 0, duration: 0.35 }, 0.2);
        wipe.to(afterLabel, { opacity: 1, duration: 0.35 }, 0.45);
        cleanups.push(() => {
          wipe.scrollTrigger?.kill();
          wipe.kill();
        });
      });

      const gap = window.matchMedia("(min-width: 768px)").matches ? 20 : 16;
      const loop = horizontalLoop(cards, {
        speed: 0.5,
        paused: false,
        repeat: -1,
        reversed: isRTL,
        paddingRight: gap,
        draggable: !isTouchDevice() && window.matchMedia("(min-width: 768px)").matches,
        onChange: (_el, i) => setIndex(i % RESULTS_PAIR_ORDER.length),
      });
      loopRef.current = loop;
      gsap.set(loop, { timeScale: isRTL ? -0.5 : 0.5 });

      const rampPause = () => gsap.to(loop, { timeScale: 0, duration: 0.6, overwrite: true });
      const rampPlay = () =>
        gsap.to(loop, { timeScale: isRTL ? -0.5 : 0.5, duration: 0.6, overwrite: true });
      section.addEventListener("pointerenter", rampPause);
      section.addEventListener("pointerleave", rampPlay);

      const velocityTick = () => {
        const velocity = getVelocity();
        if (Math.abs(velocity) < 0.4) return;
        const base = isRTL ? -0.5 : 0.5;
        const boost = gsap.utils.clamp(-3, 3, velocity * 0.05) * (isRTL ? -1 : 1);
        gsap.to(loop, {
          timeScale: boost || base,
          duration: 0.2,
          overwrite: true,
          onComplete: () => {
            gsap.to(loop, { timeScale: base, duration: 0.8, ease: "power2.out" });
          },
        });
      };
      const velocityId = window.setInterval(velocityTick, 120);

      if (loop.draggable) {
        const d = loop.draggable;
        const onDrag = () => {
          const v = d.getVelocity("x");
          gsap.set(cards, { skewX: gsap.utils.clamp(-6, 6, v / 200) });
        };
        const onEnd = () => {
          gsap.to(cards, { skewX: 0, duration: 0.8, ease: "elastic.out(1, 0.6)" });
        };
        d.addEventListener("drag", onDrag);
        d.addEventListener("throwUpdate", onDrag);
        d.addEventListener("dragend", onEnd);
        d.addEventListener("throwcomplete", onEnd);
        cleanups.push(() => {
          d.removeEventListener("drag", onDrag);
          d.removeEventListener("throwUpdate", onDrag);
          d.removeEventListener("dragend", onEnd);
          d.removeEventListener("throwcomplete", onEnd);
        });
      }

      const progress = progressRef.current;
      const progressTween = gsap.to(
        {},
        {
          duration: 1,
          repeat: -1,
          ease: "none",
          onUpdate: () => {
            if (!progress) return;
            const i = loop.current();
            const pct = ((i % RESULTS_PAIR_ORDER.length) + 1) / RESULTS_PAIR_ORDER.length;
            progress.style.width = `${pct * 100}%`;
          },
        }
      );

      cleanups.push(() => {
        section.removeEventListener("pointerenter", rampPause);
        section.removeEventListener("pointerleave", rampPlay);
        window.clearInterval(velocityId);
        progressTween.kill();
        loop.kill();
        loopRef.current = null;
      });
    };

    const enter = gsap.to(cards, {
      x: 0,
      rotation: 0,
      clipPath: "inset(0 0 0 0% round 16px)",
      duration: 1.1,
      ease: "expo.out",
      stagger: 0.07,
      delay: 0.2,
      scrollTrigger: {
        trigger: section,
        start: "top 75%",
        once: true,
        onEnter: () => {
          /* keep */
        },
      },
      onComplete: startLoop,
    });

    // If section already in view, ensure loop eventually starts
    const fallback = window.setTimeout(() => {
      if (!loopRef.current) startLoop();
    }, 2500);

    cleanups.push(() => {
      enter.scrollTrigger?.kill();
      enter.kill();
      window.clearTimeout(fallback);
    });

    // DRAG cursor
    if (cursor && !isTouchDevice() && window.matchMedia("(min-width: 768px)").matches) {
      gsap.set(cursor, { opacity: 0, scale: 0, x: 0, y: 0 });
      const xTo = gsap.quickTo(cursor, "x", { duration: 0.4, ease: "power3" });
      const yTo = gsap.quickTo(cursor, "y", { duration: 0.4, ease: "power3" });
      const onMove = (e: MouseEvent) => {
        const r = section.getBoundingClientRect();
        xTo(e.clientX - r.left - 36);
        yTo(e.clientY - r.top - 36);
      };
      const show = () => gsap.to(cursor, { opacity: 1, scale: 1, duration: 0.25 });
      const hide = () => gsap.to(cursor, { opacity: 0, scale: 0, duration: 0.2 });
      section.addEventListener("mousemove", onMove);
      section.addEventListener("mouseenter", show);
      section.addEventListener("mouseleave", hide);
      cleanups.push(() => {
        section.removeEventListener("mousemove", onMove);
        section.removeEventListener("mouseenter", show);
        section.removeEventListener("mouseleave", hide);
      });
    }

    return () => cleanups.forEach((fn) => fn());
  }, [isRTL, getVelocity, reduced]);

  const nudge = (dir: number) => {
    const loop = loopRef.current;
    if (loop) {
      if (dir > 0) loop.next({ duration: 0.55, ease: "power2.out" });
      else loop.previous({ duration: 0.55, ease: "power2.out" });
      return;
    }
    const track = trackRef.current;
    if (!track) return;
    gsap.to(track, {
      x: `+=${dir * (isRTL ? 1 : -1) * 280}`,
      duration: 0.55,
      ease: "power3.out",
    });
  };

  const dragLabel =
    language === "ar" ? "اسحب" : language === "fr" ? "GLISSER" : "DRAG";

  const metaByPair = new Map(testimonialsMeta.map((m) => [m.pairIndex, m]));
  const displayIndex = (index % RESULTS_PAIR_ORDER.length) + 1;

  return (
    <section
      id="proof"
      ref={sectionRef}
      data-nav-theme="dark"
      className="surface-ink section-padding overflow-hidden relative md:cursor-none cursor-auto"
    >
      {!isTouchDevice() ? (
        <div
          ref={cursorRef}
          className="pointer-events-none absolute left-0 top-0 z-30 hidden md:flex h-[72px] w-[72px] items-center justify-center rounded-full bg-paper text-ink font-label text-[10px] tracking-[0.16em] uppercase opacity-0 scale-0"
          aria-hidden
        >
          {dragLabel}
        </div>
      ) : null}

      <div className="container-tight mb-10 md:mb-14 flex items-end justify-between gap-4">
        <div className={cn(isRTL && "text-right")}>
          <p className="eyebrow text-paper/60 mb-4">{t.eyebrow[language]}</p>
          <h2 ref={titleRef} className="text-display-xl text-paper max-w-3xl">
            {t.title[language]}
          </h2>
        </div>
        <div className="hidden md:flex gap-2">
          <button
            type="button"
            onClick={() => nudge(-1)}
            className="h-11 w-11 rounded-full border border-paper/30 text-paper flex items-center justify-center"
            aria-label="Previous"
          >
            {isRTL ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            className="h-11 w-11 rounded-full border border-paper/30 text-paper flex items-center justify-center"
            aria-label="Next"
          >
            {isRTL ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div
        ref={trackRef}
        className={cn(
          "flex gap-4 md:gap-5 px-[var(--inset-frame)] w-max will-change-transform",
          reduced && "max-md:overflow-x-auto max-md:snap-x max-md:snap-mandatory max-md:w-full scrollbar-none",
          isRTL && reduced && "flex-row-reverse"
        )}
      >
        {RESULTS_PAIR_ORDER.map((pairIndex) => {
          const meta = metaByPair.get(pairIndex);
          const before = `/transformation-${pairIndex}-before.png`;
          const after = `/transformation-${pairIndex}-after.png`;
          return (
            <ResultCard
              key={pairIndex}
              before={before}
              after={after}
              beforeLabel={t.before[language]}
              afterLabel={t.after[language]}
              holdHint={
                language === "en"
                  ? "Hold to see before"
                  : language === "fr"
                    ? "Maintenir pour avant"
                    : "ضغط باش تشوف قبل"
              }
              meta={meta}
              isRTL={isRTL}
              reduced={reduced}
            />
          );
        })}
      </div>

      <div className="container-tight mt-6 flex items-center gap-4">
        <p className="font-label text-[12px] tracking-[0.14em] text-paper/70 tabular-nums">
          {String(displayIndex).padStart(2, "0")} / {String(RESULTS_PAIR_ORDER.length).padStart(2, "0")}
        </p>
        <div className="flex-1 h-[2px] bg-paper/15 overflow-hidden rounded-full">
          <div ref={progressRef} className="h-full bg-paper w-[6%] transition-[width] duration-300" />
        </div>
      </div>
    </section>
  );
};

const ResultCard = ({
  before,
  after,
  beforeLabel,
  afterLabel,
  holdHint,
  meta,
  isRTL,
  reduced,
}: {
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  holdHint: string;
  meta?: { firstName: string; quote: string };
  isRTL: boolean;
  reduced: boolean;
}) => {
  const [holding, setHolding] = useState(false);

  return (
    <article
      data-card
      className="snap-start shrink-0 flex flex-col gap-3"
      style={{ width: PHOTO_W }}
    >
      <div
        className="relative overflow-hidden rounded-[16px] bg-ink select-none"
        style={{ width: PHOTO_W, height: PHOTO_H, maxWidth: PHOTO_W * 1.2 }}
        onPointerDown={() => setHolding(true)}
        onPointerUp={() => setHolding(false)}
        onPointerLeave={() => setHolding(false)}
        onPointerCancel={() => setHolding(false)}
        title={holdHint}
      >
        <img
          src={before}
          alt=""
          width={PHOTO_W}
          height={PHOTO_H}
          className={cn(
            "absolute inset-0 h-full w-full object-cover transition-opacity duration-200",
            holding ? "opacity-100 z-[2]" : "opacity-40 z-[1]"
          )}
          style={{ filter: holding ? "none" : "brightness(0.55)" }}
          draggable={false}
        />
        <img
          data-after
          src={after}
          alt=""
          width={PHOTO_W}
          height={PHOTO_H}
          className={cn(
            "absolute inset-0 h-full w-full object-cover z-[2]",
            holding && "opacity-0"
          )}
          style={reduced ? undefined : { clipPath: "inset(0 100% 0 0)" }}
          draggable={false}
        />
        {!reduced && (
          <div
            data-wipe-line
            className="absolute top-0 bottom-0 w-[2px] bg-paper z-[3] pointer-events-none"
            style={{ left: 0 }}
            aria-hidden
          />
        )}
        <span
          data-before-label
          className="absolute bottom-2 start-2 z-[4] font-label text-[9px] tracking-[0.14em] uppercase text-paper bg-ink/70 px-2 py-1 rounded-pill"
        >
          {beforeLabel}
        </span>
        <span
          data-after-label
          className="absolute bottom-2 start-2 z-[4] font-label text-[9px] tracking-[0.14em] uppercase text-paper bg-ink/70 px-2 py-1 rounded-pill"
          style={{ opacity: reduced ? 1 : 0 }}
        >
          {afterLabel}
        </span>
      </div>
      {meta ? (
        <div className={cn("px-1", isRTL && "text-right")}>
          <p className="font-label text-[12px] uppercase tracking-[0.12em] text-paper">
            {meta.firstName}
          </p>
          <p className="text-body-s text-paper/70 mt-1">{meta.quote}</p>
        </div>
      ) : null}
    </article>
  );
};

export default ResultsSlider;
