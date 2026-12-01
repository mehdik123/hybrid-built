import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { useLineReveal } from "@/motion/useLineReveal";
import { useFadeUp } from "@/motion/useFadeUp";
import {
  gsap,
  ScrollTrigger,
  prefersReducedMotion,
  isMobileViewport,
  registerGsap,
} from "@/lib/gsap";
import SmartImage from "@/components/SmartImage";
import { ASSETS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const DESKTOP_TILES = [16, 1, 7, 9, 12, 15, 2, 6, 4, 8, 14, 3, 5, 10, 13] as const;
const MOBILE_TILES = [16, 1, 7, 9, 12, 15, 2, 6, 8] as const;

const copy = {
  title: {
    en: "I COACH YOU. NOT A PDF.",
    ar: "كنخدم معاك أنا. ماشي PDF.",
    fr: "JE TE COACH. PAS UN PDF.",
  },
  lineA: {
    en: "A PDF AND GOODBYE?",
    ar: "PDF وسلامة؟",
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

const StatementScene = () => {
  const { language, isRTL } = useLanguage();
  const [mobile, setMobile] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const leadRef = useRef<HTMLParagraphElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    registerGsap();
    const stage = stageRef.current;
    const grid = gridRef.current;
    const portrait = portraitRef.current;
    const lineA = lineARef.current;
    const lineB = lineBRef.current;
    if (!stage || !grid || !portrait || !lineA || !lineB) return;

    const tiles = gsap.utils.toArray<HTMLElement>(grid.querySelectorAll("[data-tile]"));
    if (!tiles.length) return;

    const isMob = isMobileViewport();
    const deckW = isMob ? 120 : 220;
    const deckH = isMob ? 165 : 300;
    const gap = 16;
    const rand = mulberry32(20260301);

    const layoutGrid = () => {
      const stageW = stage.clientWidth;
      const stageH = stage.clientHeight;
      const colCount = isMob ? 3 : 5;
      const rowCount = Math.ceil(tiles.length / colCount);
      const cellW = Math.min(tileMax, (stageW - gap * (colCount + 1)) / colCount);
      const cellHBase = cellW * 1.32;
      const totalW = colCount * cellW + (colCount - 1) * gap;
      const totalH = rowCount * cellHBase + (rowCount - 1) * gap;
      const originX = (stageW - totalW) / 2;
      const originY = (stageH - totalH) / 2;

      return tiles.map((el, i) => {
        const col = i % colCount;
        const row = Math.floor(i / colCount);
        const tall = i % 2 === 0;
        const h = cellW * (tall ? 1.4 : 1.25);
        const x = originX + col * (cellW + gap);
        const y = originY + row * (cellHBase + gap) + (cellHBase - h) / 2;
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

    if (prefersReducedMotion()) {
      tiles.forEach((el, i) => {
        if (i < 9) {
          gsap.set(el, { x: slots[i].x, y: slots[i].y, opacity: 1, scale: 1, rotation: 0 });
        } else {
          gsap.set(el, { opacity: 0 });
        }
      });
      gsap.set(portrait, {
        opacity: 1,
        scale: 1,
        width: isMob ? "86vw" : "55vw",
        height: isMob ? "60vh" : "70vh",
      });
      gsap.set(lineA, { opacity: 0, yPercent: -100 });
      gsap.set(lineB, { opacity: 1, yPercent: 0 });
      return;
    }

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
      scale: deckW / (isMob ? window.innerWidth * 0.86 : window.innerWidth * 0.55),
      width: isMob ? "86vw" : "min(55vw, 560px)",
      height: isMob ? "60vh" : "min(70vh, 720px)",
      xPercent: -50,
      yPercent: -50,
      left: "50%",
      top: "50%",
      zIndex: 25,
    });
    gsap.set(lineA, { opacity: 0.6, yPercent: 0 });
    gsap.set(lineB, { opacity: 0, yPercent: 100 });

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
      },
    });

    // 0–15% hold
    tl.to({}, { duration: 0.15 });

    // 15–45% shuffle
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
      0.15
    );

    // 45–65% gather to deck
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
        duration: 0.2,
        ease: "power2.inOut",
        stagger: { each: 0.012, from: "edges" },
      },
      0.45
    );

    // 60–85% tiles fade, portrait grows (scale, not width/height)
    tl.to(
      tiles,
      {
        opacity: 0,
        scale: 0.9,
        duration: 0.25,
        stagger: { each: 0.015, from: "edges" },
        ease: "power2.in",
      },
      0.6
    );
    tl.to(
      portrait,
      {
        opacity: 1,
        scale: 1,
        duration: 0.25,
        ease: "power2.out",
      },
      0.6
    );

    // 80–95% line swap
    tl.to(lineA, { yPercent: -100, opacity: 0, duration: 0.12, ease: "power2.inOut" }, 0.8);
    tl.to(lineB, { yPercent: 0, opacity: 1, duration: 0.12, ease: "power2.inOut" }, 0.82);

    // 95–100% hold
    tl.to({}, { duration: 0.05 });

    return () => {
      enter.scrollTrigger?.kill();
      enter.kill();
      tl.scrollTrigger?.kill();
      tl.kill();
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === stage) st.kill();
      });
    };
  }, [mobile, language, tileMax]);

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
            "text-body-l text-ink/70 text-col mx-auto mt-5",
            isRTL && "text-right md:text-center"
          )}
        >
          {landing.hero.proofLine[language] || landing.offer.valueLead[language]}
        </p>
      </div>

      <div ref={stageRef} className="relative h-[100svh] w-full overflow-hidden bg-paper">
        <div ref={gridRef} className="absolute inset-0 z-[2]">
          {indices.map((n) => (
            <div
              key={n}
              data-tile
              className="absolute left-0 top-0 overflow-hidden bg-ink/10 will-change-transform"
              style={{
                borderRadius: 12,
                maxWidth: tileMax,
              }}
            >
              <img
                src={`/transformation-${n}-after.png`}
                alt=""
                width={220}
                height={330}
                className="h-full w-full object-cover"
                style={{ filter: "grayscale(1) contrast(1.05)" }}
                loading="lazy"
                decoding="async"
                draggable={false}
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
            style={{ filter: "grayscale(1) contrast(1.05)" }}
            priority
          />
        </div>

        <div className="pointer-events-none absolute inset-x-4 z-40 flex justify-center top-[58%] md:inset-x-8 md:top-[55%]">
          <div
            className="relative overflow-hidden w-full max-w-4xl text-center"
            style={{ minHeight: "2.2em" }}
          >
            <p
              ref={lineARef}
              className="absolute inset-x-0 text-display-xl text-paper text-center drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]"
              style={{ textWrap: "balance", opacity: 0.6 }}
            >
              {copy.lineA[language]}
            </p>
            <p
              ref={lineBRef}
              className="absolute inset-x-0 text-display-xl text-paper text-center drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]"
              style={{ textWrap: "balance" }}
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

      <div className="h-24" aria-hidden />
    </section>
  );
};

export default StatementScene;
