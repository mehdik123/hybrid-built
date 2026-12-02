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

/** 15 client after photos. Pair 1 is the same client as pair 16, so it is not shown twice. */
const DESKTOP_TILES = [16, 7, 9, 12, 15, 2, 6, 4, 8, 14, 3, 5, 10, 13, 11] as const;
const MOBILE_TILES = [16, 7, 9, 12, 15, 2, 6, 8, 4] as const;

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
  const colCount = mobile ? 3 : 5;
  const rowCount = 3;
  /** Tiles are rendered once at this size; the grid size is a scale on top. */
  const deckW = mobile ? 120 : 220;
  const deckH = mobile ? 165 : 300;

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

    const wraps = gsap.utils.toArray<HTMLElement>(grid.querySelectorAll("[data-tile-wrap]"));
    const tiles = gsap.utils.toArray<HTMLElement>(grid.querySelectorAll("[data-tile]"));
    if (!tiles.length) return;

    const HEADER = 72;
    const gap = mobile ? 12 : 16;
    const side = 16;
    const rand = mulberry32(20260301);
    // Shuffle offsets as fractions of the stage so they stay valid after a resize.
    const shuffle = tiles.map(() => ({
      fx: (rand() * 24 - 12) / 100,
      fy: (rand() * 24 - 12) / 100,
      rotation: rand() * 28 - 14,
      scale: 0.85 + rand() * 0.25,
    }));
    const gatherRot = tiles.map(() => rand() * 12 - 6);

    type Layout = {
      slots: { x: number; y: number }[];
      s: number;
      cx: number;
      cy: number;
      stageW: number;
      pScale: number;
    };
    let L: Layout = { slots: [], s: 1, cx: 0, cy: 0, stageW: 0, pScale: 1 };

    // Everything that reads layout lives here and runs only at build and ScrollTrigger refresh.
    const measure = () => {
      const stageW = stage.clientWidth;
      const stageH = stage.clientHeight;

      const pW = mobile ? Math.min(stageW * 0.86, 560) : Math.min(stageW * 0.55, 560);
      const pH = mobile ? pW * 1.25 : Math.min(stageH * 0.7, 720);
      portrait.style.width = pW + "px";
      portrait.style.height = pH + "px";
      setLineFontSize(pW);

      const availW = stageW - side * 2;
      const availH = stageH - HEADER - 64;
      const sFromW = (availW - gap * (colCount - 1)) / colCount / deckW;
      const sFromH = (availH - gap * (rowCount - 1)) / rowCount / deckH;
      const sc = Math.min(1, sFromW, sFromH);
      const cellW = deckW * sc;
      const cellH = deckH * sc;
      const totalW = colCount * cellW + gap * (colCount - 1);
      const totalH = rowCount * cellH + gap * (rowCount - 1);
      const ox = (stageW - totalW) / 2;
      const oy = Math.max(HEADER + 32, (stageH - totalH) / 2);
      const slots = tiles.map((_, i) => {
        const col = i % colCount;
        const row = Math.floor(i / colCount);
        const left = ox + col * (cellW + gap);
        const top = oy + row * (cellH + gap);
        // transform-origin is the centre, so shift by the scaled-away margin
        return { x: left - (deckW * (1 - sc)) / 2, y: top - (deckH * (1 - sc)) / 2 };
      });
      L = {
        slots,
        s: sc,
        cx: (stageW - deckW) / 2,
        cy: (stageH - deckH) / 2,
        stageW,
        pScale: deckW / pW,
      };
    };

    let cancelled = false;
    let ctx: gsap.Context | null = null;

    const build = () => {
      if (cancelled) return;
      measure();
      ctx = gsap.context(() => {
        gsap.set(lineA, { opacity: 0, yPercent: 0 });
        gsap.set(lineB, { opacity: 0, yPercent: 100 });

        gsap.fromTo(
          wraps,
          { opacity: 0, yPercent: 12 },
          {
            opacity: 1,
            yPercent: 0,
            duration: 0.7,
            stagger: { each: 0.04, from: "random" },
            ease: "power3.out",
            scrollTrigger: { trigger: stage, start: "top 80%", once: true },
          }
        );

        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: stage,
            pin: true,
            start: "top top",
            end: mobile ? "+=110%" : "+=160%",
            scrub: 0.8,
            invalidateOnRefresh: true,
            refreshPriority: 1,
            onRefreshInit: measure,
            onToggle: (self) => stage.classList.toggle("scene-pinned", self.isActive),
          },
        });

        // Start state: every tile at its grid slot, the photo at deck size and invisible.
        tl.set(tiles, { x: (i) => L.slots[i].x, y: (i) => L.slots[i].y, scale: () => L.s, rotation: 0 }, 0);
        tl.set(portrait, { opacity: 0, scale: () => L.pScale }, 0);

        // 0.10–0.40 shuffle
        tl.to(
          tiles,
          {
            x: (i) => L.slots[i].x + shuffle[i].fx * L.stageW,
            y: (i) => L.slots[i].y + shuffle[i].fy * L.stageW,
            rotation: (i) => shuffle[i].rotation,
            scale: (i) => L.s * shuffle[i].scale,
            duration: 0.3,
            stagger: { each: 0.008, from: "random" },
          },
          0.1
        );

        // 0.40–0.58 gather into one deck
        tl.to(
          tiles,
          {
            x: () => L.cx,
            y: () => L.cy,
            scale: 1,
            rotation: (i) => gatherRot[i],
            duration: 0.18,
            stagger: { each: 0.008, from: "edges" },
          },
          0.4
        );

        // 0.56–0.78 deck dissolves, photo grows from deck size
        tl.to(tiles, { opacity: 0, duration: 0.2, stagger: { each: 0.008, from: "edges" } }, 0.56);
        tl.to(portrait, { opacity: 1, scale: 1, duration: 0.22 }, 0.56);

        // 0.80 first line in, 0.90 swap to the second line
        tl.to(lineA, { opacity: 1, duration: 0.06 }, 0.8);
        tl.to(lineA, { yPercent: -100, opacity: 0, duration: 0.07 }, 0.9);
        tl.to(lineB, { yPercent: 0, opacity: 1, duration: 0.07 }, 0.9);
        tl.to({}, { duration: 0.03 }, 0.97);
      }, stage);
    };

    // Build once, after every image in the scene has decoded.
    const imgs = Array.from(stage.querySelectorAll("img"));
    void Promise.all(imgs.map((img) => img.decode().catch(() => undefined))).then(build);

    return () => {
      cancelled = true;
      ctx?.revert();
      stage.classList.remove("scene-pinned");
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
            "text-lead mx-auto mt-5",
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
                      loading="eager"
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
            {indices.map((n, i) => (
              <div
                key={n}
                data-tile-wrap
                className="absolute left-0 top-0"
                style={{ width: deckW, height: deckH, opacity: 0, zIndex: 2 + ((i * 7) % 15) }}
              >
                <div
                  data-tile
                  className="scene-tile h-full w-full overflow-hidden bg-ink/10"
                  style={{ borderRadius: 12 }}
                >
                  <img
                    src={`/transformation-${n}-after-gray.webp`}
                    alt=""
                    width={deckW}
                    height={deckH}
                    className="h-full w-full object-cover"
                    loading="eager"
                    decoding="async"
                    draggable={false}
                  />
                </div>
              </div>
            ))}
          </div>

          <div
            ref={portraitRef}
            data-portrait
            className="scene-portrait pointer-events-none absolute inset-0 z-[25] m-auto overflow-hidden"
            style={{ borderRadius: 16, opacity: 0 }}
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
                className="text-paper whitespace-nowrap"
                style={{ gridArea: "1 / 1", opacity: 0 }}
                aria-hidden
              >
                {copy.lineA[language]}
              </p>
              <p
                ref={lineBRef}
                className="text-paper whitespace-nowrap"
                style={{ gridArea: "1 / 1", opacity: 0 }}
                aria-hidden
              >
                {copy.lineB[language]}
              </p>
            </div>
          </div>

          <div
            className="pointer-events-none absolute inset-0 z-0 opacity-[0.08]"
            style={{ backgroundImage: "url(/grain.png)", backgroundSize: "128px 128px" }}
            aria-hidden
          />
        </div>
      )}

      <div className="h-24" aria-hidden />
    </section>
  );
};

export default StatementScene;
