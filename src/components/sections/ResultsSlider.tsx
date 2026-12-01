import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { RESULTS_PAIR_ORDER, testimonialsMeta } from "@/content/testimonials";
import SmartImage from "@/components/SmartImage";
import { useLineReveal } from "@/motion/useLineReveal";
import { Draggable, gsap, prefersReducedMotion, isTouchDevice, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const PHOTO_W = 240;
const PHOTO_H = 360;

const ResultsSlider = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.proof;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  useLineReveal(titleRef);

  useEffect(() => {
    registerGsap();
    const track = trackRef.current;
    const cursor = cursorRef.current;
    const section = sectionRef.current;
    if (!track || !section || prefersReducedMotion()) return;

    const cards = gsap.utils.toArray<HTMLElement>(track.children);
    let drag: Draggable[] | null = null;
    const finePointer =
      !isTouchDevice() && window.matchMedia("(min-width: 768px)").matches;

    if (finePointer) {
      drag = Draggable.create(track, {
        type: "x",
        inertia: true,
        bounds: section,
        edgeResistance: 0.85,
        dragClickables: true,
        onDrag() {
          const v = this.getVelocity("x");
          const skew = gsap.utils.clamp(-6, 6, v / 200);
          gsap.set(cards, { skewX: skew });
        },
        onThrowUpdate() {
          const v = this.getVelocity("x");
          const skew = gsap.utils.clamp(-6, 6, v / 200);
          gsap.set(cards, { skewX: skew });
        },
        onDragEnd() {
          gsap.to(cards, { skewX: 0, duration: 0.8, ease: "elastic.out(1, 0.6)" });
        },
        onThrowComplete() {
          gsap.to(cards, { skewX: 0, duration: 0.8, ease: "elastic.out(1, 0.6)" });
        },
      });
    }

    if (cursor && finePointer) {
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
        drag?.[0]?.kill();
        section.removeEventListener("mousemove", onMove);
        section.removeEventListener("mouseenter", show);
        section.removeEventListener("mouseleave", hide);
      };
    }

    return () => {
      drag?.[0]?.kill();
    };
  }, []);

  const nudge = (dir: number) => {
    const track = trackRef.current;
    if (!track) return;
    gsap.to(track, {
      x: `+=${dir * (isRTL ? 1 : -1) * 320}`,
      duration: 0.6,
      ease: "power3.out",
    });
  };

  const dragLabel =
    language === "ar" ? "اسحب" : language === "fr" ? "GLISSER" : "DRAG";

  const metaByPair = new Map(testimonialsMeta.map((m) => [m.pairIndex, m]));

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
          "max-md:overflow-x-auto max-md:snap-x max-md:snap-mandatory max-md:w-full scrollbar-none",
          isRTL && "flex-row-reverse"
        )}
      >
        {RESULTS_PAIR_ORDER.map((pairIndex) => {
          const meta = metaByPair.get(pairIndex);
          const before = `/transformation-${pairIndex}-before.png`;
          const after = `/transformation-${pairIndex}-after.png`;
          return (
            <article
              key={pairIndex}
              className="snap-start shrink-0 flex flex-col gap-3"
              style={{ width: PHOTO_W * 2 + 4 }}
            >
              <div className="grid grid-cols-2 gap-1 overflow-hidden rounded-[12px] bg-ink">
                <div className="relative bg-ink/40" style={{ width: PHOTO_W, height: PHOTO_H }}>
                  <SmartImage
                    src={before}
                    alt=""
                    className="h-full w-full object-cover max-w-[120%]"
                    width={PHOTO_W}
                    height={PHOTO_H}
                  />
                  <span className="absolute bottom-2 start-2 font-label text-[9px] tracking-[0.14em] uppercase text-paper bg-ink/70 px-2 py-1 rounded-pill">
                    {t.before[language]}
                  </span>
                </div>
                <div className="relative bg-ink/40" style={{ width: PHOTO_W, height: PHOTO_H }}>
                  <SmartImage
                    src={after}
                    alt=""
                    className="h-full w-full object-cover"
                    width={PHOTO_W}
                    height={PHOTO_H}
                  />
                  <span className="absolute bottom-2 start-2 font-label text-[9px] tracking-[0.14em] uppercase text-paper bg-ink/70 px-2 py-1 rounded-pill">
                    {t.after[language]}
                  </span>
                </div>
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
        })}
      </div>
    </section>
  );
};

export default ResultsSlider;
