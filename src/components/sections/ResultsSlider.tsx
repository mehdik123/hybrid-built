import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { RESULTS_PAIR_ORDER } from "@/content/testimonials";
import { useLineReveal } from "@/motion/useLineReveal";
import { observeInView } from "@/motion/inView";
import { useMotionMode } from "@/hooks/useMotionMode";
import { gsap, Draggable, prefersReducedMotion, isTouchDevice, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const PAIR_COUNT = RESULTS_PAIR_ORDER.length;
const ZOOM = 0.12;
const MIN_OPACITY = 0.75;

const photoSrc = (pair: number, kind: "before" | "after") =>
  `/transformation-${pair}-${kind}.webp`;

const pad2 = (n: number) => String(n).padStart(2, "0");

type DriftApi = {
  nudge: (dir: number) => void;
  setDirection: (rtl: boolean) => void;
};

const ResultsSlider = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.proof;
  const { reduced } = useMotionMode();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<DriftApi | null>(null);
  const rtlRef = useRef(isRTL);
  rtlRef.current = isRTL;
  const [lateReady, setLateReady] = useState(false);

  useLineReveal(titleRef);

  useEffect(() => {
    const run = () => setLateReady(true);
    const idle =
      "requestIdleCallback" in window ? window.requestIdleCallback(run, { timeout: 1800 }) : null;
    const timer = window.setTimeout(run, 1200);
    return () => {
      if (idle && "cancelIdleCallback" in window) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, []);

  const writeIndex = (i: number) => {
    if (counterRef.current) counterRef.current.textContent = pad2(i + 1);
    if (progressRef.current) {
      progressRef.current.style.transform = `scaleX(${(i + 1) / PAIR_COUNT})`;
    }
  };

  // Drift engine: one gsap.ticker callback owns track x, centre zoom, counter and wipes.
  useEffect(() => {
    registerGsap();
    const section = sectionRef.current;
    const scroller = scrollerRef.current;
    const track = trackRef.current;
    if (!section || !scroller || !track) return;
    const cleanups: Array<() => void> = [];

    if (prefersReducedMotion()) {
      const card = () => track.querySelector<HTMLElement>("[data-card]");
      let last = -1;
      const onScroll = () => {
        const c = card();
        if (!c) return;
        const step = c.offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0);
        const i = Math.min(PAIR_COUNT - 1, Math.round(scroller.scrollLeft / Math.max(1, step)));
        if (i !== last) {
          last = i;
          writeIndex(i);
        }
      };
      scroller.addEventListener("scroll", onScroll, { passive: true });
      apiRef.current = {
        nudge: (dir) => {
          const c = card();
          if (!c) return;
          const step = c.offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0);
          scroller.scrollBy({ left: step * dir * (rtlRef.current ? -1 : 1), behavior: "smooth" });
        },
        setDirection: () => undefined,
      };
      writeIndex(0);
      return () => {
        scroller.removeEventListener("scroll", onScroll);
        apiRef.current = null;
      };
    }

    const cards = gsap.utils.toArray<HTMLElement>(track.querySelectorAll("[data-card]"));
    if (!cards.length) return;

    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const speed = mobile ? 30 : 40;
    const state = { x: 0, ts: 1, dir: rtlRef.current ? -1 : 1 };
    let dragging = false;
    let hovering = false;
    let running = false;

    let cardW = 0;
    let step = 0;
    let loopW = 1;
    let centre = 0;
    let centres: number[] = [];
    const measure = () => {
      cardW = cards[0].offsetWidth;
      step = cardW + (parseFloat(getComputedStyle(track).columnGap) || 0);
      loopW = Math.max(1, step * PAIR_COUNT);
      centre = scroller.clientWidth / 2;
      centres = cards.map((c) => c.offsetLeft + c.offsetWidth / 2);
    };
    measure();
    state.x = centre - centres[0];

    const wrapX = gsap.utils.wrap(-loopW, 0);
    const setX = gsap.quickSetter(track, "x", "px") as (v: number) => void;
    const setScale = cards.map((c) => {
      const sx = gsap.quickSetter(c, "scaleX") as (v: number) => void;
      const sy = gsap.quickSetter(c, "scaleY") as (v: number) => void;
      return (v: number) => {
        sx(v);
        sy(v);
      };
    });
    const setAlpha = cards.map((c) => gsap.quickSetter(c, "opacity") as (v: number) => void);
    const resting = cards.map(() => true);
    gsap.set(cards, { transformOrigin: "50% 50%", opacity: MIN_OPACITY });

    const wiped = new WeakSet<HTMLElement>();
    const playWipe = (card: HTMLElement) => {
      wiped.add(card);
      const after = card.querySelector<HTMLElement>("[data-after]");
      const line = card.querySelector<HTMLElement>("[data-wipe-line]");
      if (!after) return;
      const tl = gsap.timeline();
      tl.fromTo(
        after,
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 0.8, ease: "power3.inOut" },
        0
      );
      if (line) {
        tl.fromTo(
          line,
          { x: 0, opacity: 1 },
          { x: after.offsetWidth, duration: 0.8, ease: "power3.inOut" },
          0
        ).set(line, { opacity: 0 });
      }
    };

    let lastIdx = -1;
    let topCard: HTMLElement | null = null;
    const tick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      if (!dragging) state.x += state.dir * speed * state.ts * dt;
      const x = wrapX(state.x);
      setX(x);

      let best = Infinity;
      let bestI = 0;
      const zone = cardW * 1.2;
      for (let i = 0; i < cards.length; i++) {
        const d = Math.abs(centres[i] + x - centre);
        if (d < best) {
          best = d;
          bestI = i;
        }
        // Only cards inside the zoom zone get their own layer and per-frame writes
        if (d >= zone) {
          if (!resting[i]) {
            setScale[i](1);
            setAlpha[i](MIN_OPACITY);
            cards[i].style.willChange = "";
            resting[i] = true;
          }
          continue;
        }
        if (resting[i]) {
          cards[i].style.willChange = "transform, opacity";
          resting[i] = false;
        }
        const k = 1 - d / zone;
        setScale[i](1 + ZOOM * k);
        setAlpha[i](MIN_OPACITY + (1 - MIN_OPACITY) * k);
      }

      const card = cards[bestI];
      if (card !== topCard) {
        if (topCard) topCard.style.zIndex = "";
        card.style.zIndex = "2";
        topCard = card;
      }
      const slot = bestI % PAIR_COUNT;
      // Count in drift order: cards arrive from the left in EN/FR, from the right in AR.
      const idx = state.dir < 0 ? slot : (PAIR_COUNT - slot) % PAIR_COUNT;
      if (idx !== lastIdx) {
        lastIdx = idx;
        writeIndex(idx);
      }
      if (best < cardW * 0.6 && !wiped.has(card)) playWipe(card);
    };

    const ramp = (to: number, duration: number) =>
      gsap.to(state, { ts: to, duration, ease: "power1.inOut", overwrite: "auto" });

    let resumeCall: gsap.core.Tween | null = null;
    const scheduleResume = () => {
      resumeCall?.kill();
      resumeCall = gsap.delayedCall(2, () => {
        if (!dragging && !hovering) ramp(1, 0.6);
      });
    };

    const proxy = document.createElement("div");
    let startX = 0;
    const [drag] = Draggable.create(proxy, {
      type: "x",
      trigger: scroller,
      inertia: true,
      allowNativeTouchScrolling: true,
      zIndexBoost: false,
      cursor: "inherit",
      activeCursor: "inherit",
      onPressInit() {
        gsap.set(proxy, { x: 0 });
        startX = state.x;
      },
      onPress() {
        resumeCall?.kill();
        gsap.killTweensOf(state);
        state.ts = 0;
        dragging = true;
      },
      onDrag() {
        state.x = startX + this.x;
      },
      onThrowUpdate() {
        state.x = startX + this.x;
      },
      onRelease() {
        if (!this.isThrowing) {
          dragging = false;
          scheduleResume();
        }
      },
      onThrowComplete() {
        dragging = false;
        scheduleResume();
      },
    });
    cleanups.push(() => drag.kill());

    if (!mobile) {
      const enter = () => {
        hovering = true;
        resumeCall?.kill();
        ramp(0, 0.4);
      };
      const leave = () => {
        hovering = false;
        if (!dragging) ramp(1, 0.4);
      };
      scroller.addEventListener("pointerenter", enter);
      scroller.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        scroller.removeEventListener("pointerenter", enter);
        scroller.removeEventListener("pointerleave", leave);
      });
    }

    const setLayers = (on: boolean) => {
      track.style.willChange = on ? "transform" : "";
      if (!on) {
        cards.forEach((c, i) => {
          setScale[i](1);
          setAlpha[i](MIN_OPACITY);
          c.style.willChange = "";
          resting[i] = true;
        });
      }
    };
    const start = () => {
      if (running) return;
      running = true;
      setLayers(true);
      gsap.ticker.add(tick);
    };
    const stop = () => {
      if (!running) return;
      running = false;
      gsap.ticker.remove(tick);
      setLayers(false);
    };
    cleanups.push(observeInView(section, (inView) => (inView ? start() : stop())));
    cleanups.push(stop);

    let resizeCall: gsap.core.Tween | null = null;
    const onResize = () => {
      resizeCall?.kill();
      resizeCall = gsap.delayedCall(0.15, measure);
    };
    window.addEventListener("resize", onResize);
    cleanups.push(() => {
      window.removeEventListener("resize", onResize);
      resizeCall?.kill();
    });

    apiRef.current = {
      nudge: (dir) => {
        const sign = rtlRef.current ? 1 : -1;
        gsap.to(state, { x: `+=${step * dir * sign}`, duration: 0.6, ease: "power2.inOut" });
      },
      setDirection: (rtl) => {
        gsap.to(state, { dir: rtl ? -1 : 1, duration: 0.6, ease: "power1.inOut", overwrite: "auto" });
      },
    };

    tick(0, 0);

    return () => {
      cleanups.forEach((fn) => fn());
      resumeCall?.kill();
      gsap.killTweensOf(state);
      gsap.set(cards, { clearProps: "transform,opacity,zIndex" });
      gsap.set(track, { clearProps: "transform" });
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  // EN/FR pass left → right, AR right → left; ramp through zero on switch.
  useEffect(() => {
    apiRef.current?.setDirection(isRTL);
  }, [isRTL]);

  // Desktop "DRAG" follower
  useEffect(() => {
    const section = sectionRef.current;
    const cursor = cursorRef.current;
    if (!section || !cursor || isTouchDevice() || !window.matchMedia("(min-width: 768px)").matches) {
      return;
    }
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
    return () => {
      section.removeEventListener("mousemove", onMove);
      section.removeEventListener("mouseenter", show);
      section.removeEventListener("mouseleave", hide);
    };
  }, []);

  const nudge = (dir: number) => apiRef.current?.nudge(dir);

  const dragLabel = language === "ar" ? "اسحب" : language === "fr" ? "GLISSER" : "DRAG";
  const copies = reduced ? 1 : 2;
  const items = Array.from({ length: copies }, (_, c) =>
    RESULTS_PAIR_ORDER.map((pairIndex, i) => ({ pairIndex, i, key: `${c}-${pairIndex}` }))
  ).flat();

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

      <div className="container-tight mb-8 md:mb-12 flex items-end justify-between gap-4">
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

      {/* Track is always LTR so offsets stay positive; drift direction comes from the engine */}
      <div
        ref={scrollerRef}
        dir="ltr"
        className={cn(
          "w-full",
          reduced
            ? "overflow-x-auto overscroll-x-contain scrollbar-none snap-x snap-mandatory"
            : "[contain:layout_paint]"
        )}
        style={reduced ? { WebkitOverflowScrolling: "touch" } : undefined}
      >
        <div
          ref={trackRef}
          dir="ltr"
          className="relative flex w-max px-[var(--inset-frame)] py-4 md:py-6 gap-3 md:gap-4 [--pair-w:118px] md:[--pair-w:200px]"
        >
          {items.map(({ pairIndex, i, key }) => {
            const early = i < 4 || i >= PAIR_COUNT - 4;
            return (
              <ResultCard
                key={key}
                pairIndex={pairIndex}
                before={photoSrc(pairIndex, "before")}
                after={photoSrc(pairIndex, "after")}
                beforeLabel={t.before[language]}
                afterLabel={t.after[language]}
                isRTL={isRTL}
                reduced={reduced}
                eager={early || lateReady}
                priority={i < 4}
              />
            );
          })}
        </div>
      </div>

      <div className="container-tight mt-6 md:mt-8 flex items-center gap-4">
        <p className="font-label text-[12px] tracking-[0.14em] text-paper/70 tabular-nums" dir="ltr">
          <span ref={counterRef}>01</span> / {pad2(PAIR_COUNT)}
        </p>
        <div className="flex-1 h-[2px] bg-paper/15 overflow-hidden rounded-full">
          <div
            ref={progressRef}
            className={cn("h-full w-full bg-paper", isRTL ? "origin-right" : "origin-left")}
            style={{ transform: `scaleX(${1 / PAIR_COUNT})` }}
          />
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
      className="relative snap-center shrink-0 overflow-hidden rounded-[16px] bg-ink-2"
      style={{ width: "calc(2 * var(--pair-w) + 2px)" } as CSSProperties}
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
      <div className="relative bg-ink-2" style={{ width: "var(--pair-w, 118px)", aspectRatio: "3 / 4" }} />
    );
  }

  return (
    <div
      className="relative overflow-hidden bg-ink-2"
      style={{ width: "var(--pair-w, 118px)", aspectRatio: "3 / 4" }}
    >
      <div data-after={wipe ? "" : undefined} className="absolute inset-0" style={{ clipPath: "inset(0 0% 0 0)" }}>
        {!failed ? (
          <img
            src={href}
            alt=""
            width={200}
            height={267}
            className="absolute inset-0 h-full w-full object-cover object-top"
            style={{ opacity: visible ? 1 : 0 }}
            loading="eager"
            {...({ fetchpriority: priority ? "high" : "auto" } as Record<string, string>)}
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
          className="absolute top-0 bottom-0 left-0 w-[2px] bg-crimson z-[2] pointer-events-none opacity-0"
          aria-hidden
        />
      ) : null}
      <span
        className={cn(
          "absolute top-2 start-2 z-[3] font-label text-[10px] font-semibold tracking-[0.12em] uppercase px-2 py-1",
          tone === "after" ? "bg-crimson text-paper" : "bg-ink/85 text-paper border border-paper/20"
        )}
      >
        {label}
      </span>
    </div>
  );
};

export default ResultsSlider;
