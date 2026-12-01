import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { useLineReveal } from "@/motion/useLineReveal";
import { useFadeUp } from "@/motion/useFadeUp";
import { useMotionMode } from "@/hooks/useMotionMode";
import {
  gsap,
  ScrollTrigger,
  prefersReducedMotion,
  isMobileViewport,
  registerGsap,
} from "@/lib/gsap";
import SmartImage from "@/components/SmartImage";
import { ASSETS } from "@/lib/constants";
import { isolateLatin } from "@/lib/bidi";
import { cn } from "@/lib/utils";

/** All 16 client after photos (incl. pair 11 — confirmed client). */
const DESKTOP_TILES = [
  16, 1, 7, 9, 12, 15, 2, 6, 4, 8, 14, 3, 5, 10, 13, 11,
] as const;
const MOBILE_TILES = [16, 1, 7, 9, 12, 15, 2, 6, 8] as const;

const copy = {
  title: {
    en: "I COACH YOU. NOT A PDF.",
    ar: "كنخدم معاك أنا. ماشي PDF.",
    fr: "JE TE COACH. PAS UN PDF.",
  },
  lineA: {
    en: "A PDF AND GOODBYE?",
    ar: isolateLatin("PDF وبسلامة؟"),
    fr: "UN PDF ET SALUT?",
  },
  lineB: {
    en: "NOT WITH ME.",
    ar: "ماشي معايا.",
    fr: "PAS AVEC MOI.",
  },
};

const mulberry32 = (seed: number) => {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const longestLineChars = (a: string, b: string) => Math.max(a.length, b.length);

const StatementScene = () => {
  const { language, isRTL } = useLanguage();
  const [mobile, setMobile] = useState(() =>
    typeof window !== "undefined" ? isMobileViewport() : false
  );
  const { reduced } = useMotionMode();
  const [reducedCellW, setReducedCellW] = useState(() =>
    typeof window !== "undefined" && isMobileViewport() ? 100 : 160
  );
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const lineWrapRef = useRef<HTMLDivElement>(null);
  const lineARef = useRef<HTMLParagraphElement>(null);
  const lineBRef = useRef<HTMLParagraphElement>(null);

  useLineReveal(titleRef);
  useFadeUp(leadRef);

  useEffect(() => {
    const sync = () => setMobile(isMobileViewport());
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  const indices = mobile ? MOBILE_TILES : DESKTOP_TILES;
  const tileMax = mobile ? 120 : 220;
  const colCount = mobile ? 3 : 4;
  const rowCount = mobile ? 3 : 4;

  const setLineFontSize = (portraitW: number) => {
    const wrap = lineWrapRef.current;
    if (!wrap) return;
    const chars = longestLineChars(copy.lineA[language], copy.lineB[language]);
    const fromWidth = portraitW / (chars * 0.52);
    const displayXl =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--text-display-xl")) ||
      72;
    // --text-display-xl is a clamp string — fall back to measured display size
    const probe = document.createElement("span");
    probe.className = "text-display-xl";
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
    probe.textContent = "X";
    document.body.appendChild(probe);
    const measured = parseFloat(getComputedStyle(probe).fontSize) || displayXl;
    document.body.removeChild(probe);
    const size = Math.min(measured, fromWidth);
    wrap.style.setProperty("--scene-line-size", `${size}px`);
  };

  useEffect(() => {
    registerGsap();
    const stage = stageRef.current;
    const grid = gridRef.current;
    const portrait = portraitRef.current;
    const lineA = lineARef.current;
    const lineB = lineBRef.current;
    if (!stage || !grid || !portrait || !lineA || !lineB) return;

    // Reduced motion: plain CSS layout only, optional opacity crossfade
    if (prefersReducedMotion()) {
      lineA.style.opacity = "0";
      lineB.style.opacity = "1";
      portrait.style.opacity = "0";

      const fadeIn = () => {
        portrait.style.transition = "opacity 400ms ease";
        portrait.style.opacity = "1";
      };
      const io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          fadeIn();
          io.disconnect();
        },
        { threshold: 0.2, rootMargin: "0px 0px -10% 0px" }
      );
      io.observe(portrait);
      // Fallback if already on screen or IO misses
      const t = window.setTimeout(() => {
        const r = portrait.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) fadeIn();
      }, 200);

      const sizeReducedGrid = () => {
        const headerHeight = 72;
        const gap = 16;
        const rows = 3;
        const cols = 3;
        const stageW = stage.getBoundingClientRect().width;
        const availableW = Math.max(0, stageW - 32);
        const availableH = window.innerHeight - headerHeight - 64;
        const cellH = Math.min(
          (availableH - gap * (rows - 1)) / rows,
          tileMax * 1.4
        );
        const cellFromH = cellH / 1.4;
        const cellFromW = (availableW - gap * (cols - 1)) / cols;
        const cellW = Math.min(tileMax, cellFromH, cellFromW);
        setReducedCellW(Math.max(72, Math.floor(cellW)));
        setLineFontSize(portrait.clientWidth || Math.min(560, stageW * 0.86));
      };
      sizeReducedGrid();
      window.addEventListener("resize", sizeReducedGrid);
      void document.fonts?.ready.then(sizeReducedGrid);
      return () => {
        io.disconnect();
        window.clearTimeout(t);
        window.removeEventListener("resize", sizeReducedGrid);
      };
    }

    const tiles = gsap.utils.toArray<HTMLElement>(grid.querySelectorAll("[data-tile]"));
    if (!tiles.length) return;

    const isMob = isMobileViewport();
    const deckW = isMob ? 120 : 220;
    const deckH = isMob ? 165 : 300;
    const gap = 16;
    const headerHeight = 72;
    const rand = mulberry32(20260301);

    const layoutGrid = () => {
      // Use getBoundingClientRect so scrollbar width doesn't skew centering
      const stageW = stage.getBoundingClientRect().width;
      const stageH = stage.getBoundingClientRect().height;
      const sidePad = 16;
      const availableW = Math.max(0, stageW - sidePad * 2);
      const availableH = stageH - headerHeight - 64;
      const cellH = Math.min(
        (availableH - gap * (rowCount - 1)) / rowCount,
        tileMax * 1.4
      );
      const cellFromH = cellH / 1.4;
      const cellFromW = (availableW - gap * (colCount - 1)) / colCount;
      const cellW = Math.min(tileMax, cellFromH, cellFromW);
      const totalW = colCount * cellW + (colCount - 1) * gap;
      const totalH = rowCount * cellH + (rowCount - 1) * gap;
      const originX = (stageW - totalW) / 2;
      const minTop = headerHeight + 32;
      const originY = Math.max(minTop, (stageH - totalH) / 2);

      return tiles.map((el, i) => {
        const col = i % colCount;
        const row = Math.floor(i / colCount);
        const tall = i % 2 === 0;
        const h = Math.min(cellH, cellW * (tall ? 1.4 : 1.25));
        const x = originX + col * (cellW + gap);
        const y = originY + row * (cellH + gap) + (cellH - h) / 2;
        el.style.width = `${cellW}px`;
        el.style.height = `${h}px`;
        el.style.maxWidth = `${tileMax}px`;
        return { x, y, w: cellW, h };
      });
    };

    const slots = layoutGrid();
    const shuffle = tiles.map(() => ({
      x: (rand() * 24 - 12) * (window.innerWidth / 100),
      y: (rand() * 24 - 12) * (window.innerWidth / 100),
      rotation: rand() * 28 - 14,
      scale: 0.85 + rand() * 0.25,
      z: Math.floor(rand() * 20) + 2,
    }));
    const gatherRot = tiles.map(() => rand() * 12 - 6);
    const cx = stage.clientWidth / 2 - deckW / 2;
    const cy = stage.clientHeight / 2 - deckH / 2;

    tiles.forEach((el, i) => {
      gsap.set(el, {
        x: slots[i].x,
        y: slots[i].y + 40,
        opacity: 0,
        rotation: 0,
        scale: 1,
        zIndex: 2,
      });
    });

    gsap.set(portrait, {
      opacity: 0,
      scale: deckW / (isMob ? window.innerWidth * 0.86 : Math.min(560, window.innerWidth * 0.55)),
      left: "50%",
      top: "50%",
      xPercent: -50,
      yPercent: -50,
      width: isMob ? "86vw" : "min(55vw, 560px)",
      height: isMob ? "auto" : "min(70vh, 720px)",
      aspectRatio: isMob ? "4 / 5" : "auto",
      zIndex: 25,
    });
    gsap.set(lineA, { opacity: 0, yPercent: 0 });
    gsap.set(lineB, { opacity: 0, yPercent: 100 });

    const updateFont = () => setLineFontSize(portrait.clientWidth || 400);
    updateFont();

    const enter = gsap.to(tiles, {
      y: (i) => slots[i].y,
      opacity: 1,
      duration: 0.7,
      stagger: { each: 0.04, from: "random" },
      ease: "power3.out",
      scrollTrigger: { trigger: stage, start: "top 80%", once: true },
    });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: stage,
        pin: true,
        start: "top top",
        end: isMob ? "+=120%" : "+=180%",
        scrub: 1,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        refreshPriority: 1,
      },
    });

    // 0–0.12 hold
    tl.to({}, { duration: 0.12 });

    // 0.12–0.42 shuffle
    tl.to(
      tiles,
      {
        x: (i) => slots[i].x + shuffle[i].x,
        y: (i) => slots[i].y + shuffle[i].y,
        rotation: (i) => shuffle[i].rotation,
        scale: (i) => shuffle[i].scale,
        zIndex: (i) => shuffle[i].z,
        duration: 0.3,
        ease: "power2.inOut",
        stagger: { each: 0.01, from: "random" },
      },
      0.12
    );

    // 0.42–0.6 gather
    tl.to(
      tiles,
      {
        x: cx,
        y: cy,
        width: deckW,
        height: deckH,
        rotation: (i) => gatherRot[i],
        scale: 1,
        zIndex: (i) => 10 + i,
        duration: 0.18,
        ease: "power2.inOut",
        stagger: { each: 0.01, from: "edges" },
      },
      0.42
    );

    // 0.56–0.78 tiles fade, photo grows
    tl.to(
      tiles,
      {
        opacity: 0,
        scale: 0.9,
        duration: 0.22,
        stagger: { each: 0.012, from: "edges" },
        ease: "power2.in",
      },
      0.56
    );
    tl.to(
      portrait,
      {
        opacity: 1,
        scale: 1,
        duration: 0.22,
        ease: "power2.out",
        onUpdate: updateFont,
      },
      0.56
    );

    // 0.78–0.84 lineA fades in
    tl.to(lineA, { opacity: 1, duration: 0.06, ease: "power1.out" }, 0.78);

    // 0.88–0.96 swap to lineB
    tl.to(lineA, { yPercent: -100, opacity: 0, duration: 0.08, ease: "power2.inOut" }, 0.88);
    tl.to(lineB, { yPercent: 0, opacity: 1, duration: 0.08, ease: "power2.inOut" }, 0.88);

    // 0.96–1 hold
    tl.to({}, { duration: 0.04 });

    const onResize = () => {
      const slotsNow = layoutGrid();
      tiles.forEach((el, i) => {
        gsap.set(el, { x: slotsNow[i].x, y: slotsNow[i].y });
      });
      updateFont();
    };
    window.addEventListener("resize", onResize);
    void document.fonts?.ready.then(onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      enter.scrollTrigger?.kill();
      enter.kill();
      tl.scrollTrigger?.kill();
      tl.kill();
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === stage) st.kill();
      });
    };
  }, [mobile, language, tileMax, colCount, rowCount, reduced]);

  return (
    <section
      ref={rootRef}
      data-nav-theme="light"
      className="surface-paper relative"
      style={{ paddingTop: "calc(var(--header-offset, 72px) + 32px)" }}
    >
      <div className="container-tight px-[clamp(1.25rem,4vw,3.5rem)] text-center pb-8 md:pb-10">
        <h2 ref={titleRef} className="text-display-xl text-ink mx-auto max-w-4xl">
          {copy.title[language]}
        </h2>
        <p
          ref={leadRef}
          className={cn(
            "text-body-l text-ink/85 text-col mx-auto mt-5",
            isRTL && "text-right md:text-center"
          )}
        >
          {landing.hero.proofLine[language]}
        </p>
      </div>

      {reduced ? (
        /* Reduced motion: static centred layout, no GSAP transforms */
        <div
          ref={stageRef}
          data-nav-theme="light"
          className="relative w-full overflow-hidden bg-paper px-4 pb-10"
        >
          <div
            ref={gridRef}
            className="mx-auto grid gap-4 justify-items-center"
            style={{
              gridTemplateColumns: `repeat(3, ${reducedCellW}px)`,
              maxWidth: reducedCellW * 3 + 32,
            }}
          >
            {MOBILE_TILES.map((n, i) => {
              const tall = i % 2 === 0;
              const cellH = reducedCellW * 1.4;
              const tileH = reducedCellW * (tall ? 1.4 : 1.25);
              return (
                <div
                  key={n}
                  data-tile
                  className="overflow-hidden bg-ink/10 flex items-center justify-center"
                  style={{
                    borderRadius: 12,
                    width: reducedCellW,
                    height: cellH,
                  }}
                >
                  <div
                    className="overflow-hidden w-full"
                    style={{ height: tileH, borderRadius: 12 }}
                  >
                    <img
                      src={`/transformation-${n}-after-gray.webp`}
                      alt=""
                      width={220}
                      height={330}
                      className="h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (!img.src.includes(".png")) {
                          img.src = `/transformation-${n}-after.png`;
                        }
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div
            ref={portraitRef}
            className="relative mx-auto mt-10 w-[min(86vw,560px)] aspect-[4/5] overflow-hidden opacity-0"
            style={{ borderRadius: 16 }}
          >
            <SmartImage
              src={ASSETS.statementPortrait}
              alt=""
              className="h-full w-full object-cover"
              width={800}
              height={1000}
              priority
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: "linear-gradient(to top, rgba(10,10,10,0.65), transparent 55%)",
              }}
            />
            <div
              ref={lineWrapRef}
              className="pointer-events-none absolute inset-x-6 bottom-[18%] grid text-center"
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "var(--scene-line-size, clamp(28px, 8vw, 72px))",
                lineHeight: 0.92,
                letterSpacing: "0.012em",
                textTransform: "uppercase",
                paddingBlock: "0.08em",
                overflow: "hidden",
              }}
            >
              <p
                ref={lineARef}
                className="text-paper"
                style={{ gridArea: "1 / 1", opacity: 0 }}
                aria-hidden
              >
                {copy.lineA[language]}
              </p>
              <p ref={lineBRef} className="text-paper" style={{ gridArea: "1 / 1" }}>
                {copy.lineB[language]}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={stageRef}
          data-nav-theme="light"
          className="relative h-[100svh] w-full overflow-hidden bg-paper"
        >
          <div ref={gridRef} className="absolute inset-0 z-[2]">
            {indices.map((n) => (
              <div
                key={n}
                data-tile
                className="absolute left-0 top-0 overflow-hidden bg-ink/10 will-change-transform"
                style={{ borderRadius: 12, maxWidth: tileMax }}
              >
                <img
                  src={`/transformation-${n}-after-gray.webp`}
                  alt=""
                  width={220}
                  height={330}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.src.includes(".png")) {
                      img.src = `/transformation-${n}-after.png`;
                    }
                  }}
                />
              </div>
            ))}
          </div>

          <div
            ref={portraitRef}
            className="pointer-events-none absolute z-[25] overflow-hidden opacity-0"
            style={{ borderRadius: 16 }}
          >
            <SmartImage
              src={ASSETS.statementPortrait}
              alt=""
              className="h-full w-full object-cover"
              width={800}
              height={1000}
              priority
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background: "linear-gradient(to top, rgba(10,10,10,0.65), transparent 55%)",
              }}
            />
            <div
              ref={lineWrapRef}
              className="pointer-events-none absolute inset-x-6 bottom-[18%] grid text-center"
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "var(--scene-line-size, clamp(28px, 5vw, 72px))",
                lineHeight: 0.92,
                letterSpacing: "0.012em",
                textTransform: "uppercase",
                paddingBlock: "0.08em",
                overflow: "hidden",
              }}
            >
              <p
                ref={lineARef}
                className="text-paper"
                style={{ gridArea: "1 / 1", opacity: 0 }}
                aria-hidden
              >
                {copy.lineA[language]}
              </p>
              <p
                ref={lineBRef}
                className="text-paper"
                style={{ gridArea: "1 / 1", opacity: 0 }}
                aria-hidden
              >
                {copy.lineB[language]}
              </p>
            </div>
          </div>

          <div
            className="pointer-events-none absolute inset-0 z-[30] opacity-[0.16] mix-blend-multiply"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }}
            aria-hidden
          />
        </div>
      )}

      <div className="h-24" aria-hidden />
    </section>
  );
};

export default StatementScene;
