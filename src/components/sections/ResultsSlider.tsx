import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { RESULTS_PAIR_ORDER } from "@/content/testimonials";
import { useLineReveal } from "@/motion/useLineReveal";
import { horizontalLoop, type HorizontalLoopTimeline } from "@/motion/horizontalLoop";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { useMotionMode } from "@/hooks/useMotionMode";
import { gsap, prefersReducedMotion, isTouchDevice, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const PAIR_COUNT = RESULTS_PAIR_ORDER.length;

const photoSrc = (pair: number, kind: "before" | "after") =>
  `/transformation-${pair}-${kind}.webp`;

const ResultsSlider = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.proof;
  const { getVelocity } = useSmoothScroll();
  const { reduced } = useMotionMode();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const indexRef = useRef(0);
  const loopRef = useRef<HorizontalLoopTimeline | null>(null);
  const resumeTimer = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const [lateReady, setLateReady] = useState(false);
  const [inView, setInView] = useState(false);

  const isMobile =
    typeof window !== "undefined" &&
    (isTouchDevice() || window.matchMedia("(max-width: 767px)").matches);

  useLineReveal(titleRef);

  useEffect(() => {
    const run = () => setLateReady(true);
    const idle =
      "requestIdleCallback" in window
        ? window.requestIdleCallback(run, { timeout: 1800 })
        : null;
    const t = window.setTimeout(run, 1200);
    return () => {
      if (idle && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
      window.clearTimeout(t);
    };
  }, []);

  // Pause loop when section leaves view
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "200px", threshold: 0 }
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const loop = loopRef.current;
    const track = trackRef.current;
    if (!loop || !track) return;
    // Direction is set via timeline.reversed (EN/FR L→R, AR R→L). Keep timeScale positive.
    const speed = isMobile ? 0.4 : 0.55;
    if (inView) {
      track.style.willChange = "transform";
      if (!reduced) {
        loop.play();
        gsap.to(loop, { timeScale: speed, duration: 0.6, overwrite: true });
      }
    } else {
      track.style.willChange = "auto";
      loop.pause();
    }
  }, [inView, reduced, isMobile]);

  useEffect(() => {
    registerGsap();
    const track = trackRef.current;
    const scroller = scrollerRef.current;
    const section = sectionRef.current;
    const cursor = cursorRef.current;
    if (!track || !section) return;

    const cards = gsap.utils.toArray<HTMLElement>(track.querySelectorAll("[data-card]"));
    if (!cards.length) return;

    const cleanups: Array<() => void> = [];
    const mobile = isTouchDevice() || window.matchMedia("(max-width: 767px)").matches;

    const bindWipes = () => {
      cards.forEach((card) => {
        const after = card.querySelector<HTMLElement>("[data-after]");
        const wipeLine = card.querySelector<HTMLElement>("[data-wipe-line]");
        if (!after || prefersReducedMotion()) return;

        const io = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            io.disconnect();
            gsap.set(after, { clipPath: "inset(0 100% 0 0)" });
            if (wipeLine) gsap.set(wipeLine, { left: "0%", opacity: 1 });
            const wipe = gsap.timeline({ delay: 0.3 });
            wipe.to(after, { clipPath: "inset(0 0% 0 0)", duration: 0.8, ease: "power3.inOut" }, 0);
            if (wipeLine) {
              wipe.to(wipeLine, { left: "100%", duration: 0.8, ease: "power3.inOut" }, 0);
              wipe.set(wipeLine, { opacity: 0 });
            }
            cleanups.push(() => wipe.kill());
          },
          { threshold: 0.35 }
        );
        io.observe(card);
        cleanups.push(() => io.disconnect());
      });
    };

    // Reduced motion only: native scroller fallback
    if (prefersReducedMotion()) {
      gsap.set(cards, { opacity: 1, clearProps: "transform,clipPath,x,y,rotation" });
      gsap.set(track, { clearProps: "transform,x" });
      bindWipes();
      if (scroller) {
        const onScroll = () => {
          const card = cards[0];
          if (!card) return;
          const w = card.offsetWidth + 12;
          const i = Math.round(Math.abs(scroller.scrollLeft) / Math.max(1, w));
          const next = ((i % PAIR_COUNT) + PAIR_COUNT) % PAIR_COUNT;
          indexRef.current = next;
          setIndex(next);
          if (progressRef.current) {
            progressRef.current.style.width = `${((next + 1) / PAIR_COUNT) * 100}%`;
          }
        };
        scroller.addEventListener("scroll", onScroll, { passive: true });
        cleanups.push(() => scroller.removeEventListener("scroll", onScroll));
      }
      return () => cleanups.forEach((fn) => fn());
    }

    gsap.set(cards, {
      x: mobile ? 40 : 140,
      rotation: mobile ? 0 : 3,
      clipPath: mobile ? "none" : "inset(0 0 0 100% round 16px)",
      opacity: 1,
    });

    let loopStarted = false;
    // Default loop moves R→L. Reverse for EN/FR so cards pass L→R; Arabic keeps R→L.
    const baseSpeed = mobile ? 0.4 : 0.55;
    const passLeftToRight = !isRTL;

    const scheduleResume = () => {
      if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
      resumeTimer.current = window.setTimeout(() => {
        const loop = loopRef.current;
        if (!loop) return;
        loop.play();
        gsap.to(loop, { timeScale: baseSpeed, duration: 0.6, overwrite: true });
      }, 2500);
    };

    const startLoop = () => {
      if (loopStarted) return;
      loopStarted = true;
      gsap.set(cards, { clearProps: "x,rotation,clipPath" });
      bindWipes();

      const gap = mobile ? 12 : 16;
      const loop = horizontalLoop(cards, {
        speed: baseSpeed,
        paused: false,
        repeat: -1,
        reversed: passLeftToRight,
        paddingRight: gap,
        draggable: true,
        onChange: (_el, i) => {
          const next = ((i % PAIR_COUNT) + PAIR_COUNT) % PAIR_COUNT;
          indexRef.current = next;
          setIndex(next);
        },
        onPress: () => {
          if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
          gsap.to(loopRef.current, { timeScale: 0, duration: 0.15, overwrite: true });
        },
        onRelease: scheduleResume,
        onThrowComplete: scheduleResume,
      });
      loopRef.current = loop;
      gsap.set(loop, { timeScale: baseSpeed });

      const rampPause = () => gsap.to(loop, { timeScale: 0, duration: 0.6, overwrite: true });
      const rampPlay = () =>
        gsap.to(loop, { timeScale: baseSpeed, duration: 0.6, overwrite: true });
      if (!mobile) {
        section.addEventListener("pointerenter", rampPause);
        section.addEventListener("pointerleave", rampPlay);
      }

      const velocityTick = () => {
        if (mobile) return;
        const velocity = getVelocity();
        if (Math.abs(velocity) < 0.4) return;
        const boost = gsap.utils.clamp(0.2, 3, baseSpeed + Math.abs(velocity) * 0.05);
        gsap.to(loop, {
          timeScale: boost,
          duration: 0.2,
          overwrite: true,
          onComplete: () => {
            gsap.to(loop, { timeScale: baseSpeed, duration: 0.8, ease: "power2.out" });
          },
        });
      };
      const velocityId = window.setInterval(velocityTick, 120);

      if (loop.draggable && !mobile) {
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
            const i = ((loop.current() % PAIR_COUNT) + PAIR_COUNT) % PAIR_COUNT;
            progress.style.width = `${((i + 1) / PAIR_COUNT) * 100}%`;
          },
        }
      );

      cleanups.push(() => {
        if (!mobile) {
          section.removeEventListener("pointerenter", rampPause);
          section.removeEventListener("pointerleave", rampPlay);
        }
        window.clearInterval(velocityId);
        if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
        progressTween.kill();
        loop.kill();
        loopRef.current = null;
      });
    };

    const waitFirstFour = async () => {
      const imgs = Array.from(
        track.querySelectorAll<HTMLImageElement>("[data-card][data-eager] img")
      );
      await Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
    };

    let enter: gsap.core.Tween | null = null;
    void waitFirstFour().then(() => {
      if (mobile) {
        gsap.set(cards, { x: 0, rotation: 0, clipPath: "none" });
        startLoop();
        return;
      }
      enter = gsap.to(cards, {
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
        },
        onComplete: startLoop,
      });
      cleanups.push(() => {
        enter?.scrollTrigger?.kill();
        enter?.kill();
      });
    });

    const fallback = window.setTimeout(() => {
      if (!loopRef.current) startLoop();
    }, 2800);
    cleanups.push(() => window.clearTimeout(fallback));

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
    const scroller = scrollerRef.current;
    const card = trackRef.current?.querySelector<HTMLElement>("[data-card]");
    if (!scroller || !card) return;
    scroller.scrollBy({
      left: (card.offsetWidth + 12) * dir * (isRTL ? -1 : 1),
      behavior: "smooth",
    });
  };

  const dragLabel =
    language === "ar" ? "اسحب" : language === "fr" ? "GLISSER" : "DRAG";
  const displayIndex = (index % PAIR_COUNT) + 1;

  return (
    <section
      id="proof"
      ref={sectionRef}
      data-nav-theme="dark"
      className="surface-ink relative overflow-hidden md:cursor-none cursor-auto pt-[var(--section-pad,clamp(3.5rem,8vw,6.5rem))] pb-16"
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

      {/* Track is always LTR: horizontalLoop measures offsetLeft and breaks under dir=rtl */}
      <div
        ref={scrollerRef}
        dir="ltr"
        className={cn(
          "w-full",
          reduced && "overflow-x-auto overscroll-x-contain scrollbar-none"
        )}
        style={reduced ? { WebkitOverflowScrolling: "touch", touchAction: "pan-x pan-y" } : undefined}
      >
        <div
          ref={trackRef}
          dir="ltr"
          className={cn(
            "flex px-[var(--inset-frame)] w-max",
            "max-md:gap-3 md:gap-4",
            reduced && "max-md:snap-x max-md:snap-mandatory"
          )}
        >
          {RESULTS_PAIR_ORDER.map((pairIndex, i) => (
            <ResultCard
              key={pairIndex}
              pairIndex={pairIndex}
              before={photoSrc(pairIndex, "before")}
              after={photoSrc(pairIndex, "after")}
              beforeLabel={t.before[language]}
              afterLabel={t.after[language]}
              isRTL={isRTL}
              reduced={reduced}
              eager={i < 4 || lateReady}
              priority={i < 4}
            />
          ))}
        </div>
      </div>

      <div className="container-tight mt-8 flex items-center gap-4">
        <p className="font-label text-[12px] tracking-[0.14em] text-paper/70 tabular-nums">
          {String(displayIndex).padStart(2, "0")} / {String(PAIR_COUNT).padStart(2, "0")}
        </p>
        <div className="flex-1 h-[2px] bg-paper/15 overflow-hidden rounded-full">
          <div ref={progressRef} className="h-full bg-paper w-[6%]" />
        </div>
      </div>
    </section>
  );
};

const ResultCard = ({
  pairIndex,
  before,
  after,
  beforeLabel,
  afterLabel,
  isRTL,
  reduced,
  eager,
  priority,
}: {
  pairIndex: number;
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  isRTL: boolean;
  reduced: boolean;
  eager: boolean;
  priority: boolean;
}) => {
  const beforeSlot = (
    <PhotoSlot
      src={before}
      label={beforeLabel}
      tone="before"
      eager={eager}
      priority={priority}
      fallback={`/transformation-${pairIndex}-before.png`}
    />
  );
  const afterSlot = (
    <PhotoSlot
      src={after}
      label={afterLabel}
      tone="after"
      eager={eager}
      priority={priority}
      wipe={!reduced}
      fallback={`/transformation-${pairIndex}-after.png`}
    />
  );

  return (
    <article
      data-card
      data-eager={priority ? "" : undefined}
      className="snap-start shrink-0 overflow-hidden rounded-[16px] bg-ink-2"
      style={
        {
          ["--pair-w"]: "clamp(118px, 30vw, 200px)",
          width: "calc(2 * var(--pair-w) + 2px)",
        } as CSSProperties
      }
    >
      <div className={cn("flex", isRTL && "flex-row-reverse")}>
        {isRTL ? (
          <>
            {afterSlot}
            <div className="w-[2px] shrink-0 bg-paper self-stretch" aria-hidden />
            {beforeSlot}
          </>
        ) : (
          <>
            {beforeSlot}
            <div className="w-[2px] shrink-0 bg-paper self-stretch" aria-hidden />
            {afterSlot}
          </>
        )}
      </div>
    </article>
  );
};

const PhotoSlot = ({
  src,
  fallback,
  label,
  tone,
  eager,
  priority,
  wipe,
}: {
  src: string;
  fallback: string;
  label: string;
  tone: "before" | "after";
  eager: boolean;
  priority: boolean;
  wipe?: boolean;
}) => {
  const [visible, setVisible] = useState(false);
  const [href, setHref] = useState(src);
  const [failed, setFailed] = useState(false);

  if (!eager) {
    return (
      <div
        className="relative bg-ink-2"
        style={{ width: "var(--pair-w, 118px)", aspectRatio: "3 / 4" }}
      />
    );
  }

  return (
    <div
      className="relative overflow-hidden bg-ink-2"
      style={{ width: "var(--pair-w, 118px)", aspectRatio: "3 / 4", maxWidth: "240px" }}
    >
      <div
        data-after={wipe ? "" : undefined}
        className="absolute inset-0"
        style={{ clipPath: "inset(0 0% 0 0)" }}
      >
        {!failed ? (
          <img
            src={href}
            alt=""
            width={118}
            height={157}
            className="absolute inset-0 h-full w-full object-cover object-top"
            style={{ opacity: visible ? 1 : 0 }}
            loading="eager"
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            draggable={false}
            onLoad={() => setVisible(true)}
            onError={() => {
              if (href !== fallback) setHref(fallback);
              else {
                setFailed(true);
                setVisible(true);
              }
            }}
          />
        ) : null}
      </div>
      {wipe ? (
        <div
          data-wipe-line
          className="absolute top-0 bottom-0 w-[2px] bg-crimson z-[2] pointer-events-none opacity-0"
          style={{ left: 0 }}
          aria-hidden
        />
      ) : null}
      <span
        className={cn(
          "absolute top-2 start-2 z-[3] font-label text-[10px] font-semibold tracking-[0.12em] uppercase px-2 py-1",
          tone === "after"
            ? "bg-crimson text-paper"
            : "bg-ink/85 text-paper border border-paper/20"
        )}
      >
        {label}
      </span>
    </div>
  );
};

export default ResultsSlider;
