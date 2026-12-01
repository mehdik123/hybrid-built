import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { quizCopy } from "@/content/quiz";
import QuizCard from "@/components/QuizCard";
import LazyVideo from "@/components/LazyVideo";
import SmartImage from "@/components/SmartImage";
import { useLineReveal } from "@/motion/useLineReveal";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { gsap, ScrollTrigger, prefersReducedMotion, isMobileViewport } from "@/lib/gsap";
import { ASSETS } from "@/lib/constants";
import heroVideoSrc from "@/assets/hero-bg.mp4";
import heroPosterSrc from "@/assets/hero-poster.jpg";
import { cn } from "@/lib/utils";

type HeroSectionProps = {
  introReady?: boolean;
};

const HeroSection = ({ introReady = true }: HeroSectionProps) => {
  const { language, isRTL } = useLanguage();
  const t = landing.hero;
  const isMobile = useIsMobile();
  const { scrollTo } = useSmoothScroll();
  const rootRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLParagraphElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const quizWrapRef = useRef<HTMLDivElement>(null);

  useLineReveal(headlineRef, { start: "top 90%" });

  useEffect(() => {
    const video = videoRef.current;
    const root = rootRef.current;
    if (!video || !root) return;
    let cancelled = false;
    let inView = true;

    const kick = async () => {
      if (cancelled || !inView || !video.paused) return;
      try {
        video.muted = true;
        video.playsInline = true;
        await video.play();
      } catch {
        /* retry on gesture */
      }
    };

    const onKick = () => void kick();
    void kick();
    ["loadeddata", "canplay"].forEach((e) => video.addEventListener(e, onKick));
    const gestures = ["pointerup", "touchend", "click", "keydown"] as const;
    gestures.forEach((e) => document.addEventListener(e, onKick, { passive: true }));

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) void kick();
        else video.pause();
      },
      { threshold: 0.05 }
    );
    io.observe(root);

    return () => {
      cancelled = true;
      ["loadeddata", "canplay"].forEach((e) => video.removeEventListener(e, onKick));
      gestures.forEach((e) => document.removeEventListener(e, onKick));
      io.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!introReady || prefersReducedMotion()) return;
    const media = mediaRef.current;
    const word = wordRef.current;
    const quiz = quizWrapRef.current;
    if (!media) return;

    gsap.fromTo(media, { scale: 1.08 }, { scale: 1, duration: 6, ease: "power1.out" });

    if (quiz) {
      gsap.fromTo(
        quiz,
        { y: 60, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", delay: 0.35 }
      );
    }

    if (word && !isMobileViewport()) {
      gsap.fromTo(
        word,
        { yPercent: 0 },
        {
          yPercent: 12,
          ease: "none",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.8,
          },
        }
      );
    }

    return () => {
      ScrollTrigger.getAll().forEach((st) => {
        if (st.trigger === rootRef.current) st.kill();
      });
    };
  }, [introReady]);

  const productsLink = t.productsLink[language];

  return (
    <section
      ref={rootRef}
      data-nav-theme="dark"
      className="relative h-[100svh] min-h-[520px]"
    >
      <div
        className="inset-frame absolute left-0 right-0 top-0 h-[calc(100svh-var(--inset-frame)*2)] overflow-hidden"
        style={{ marginTop: "var(--inset-frame)" }}
      >
        <div ref={mediaRef} className="absolute inset-0 will-change-transform">
          <SmartImage
            src={heroPosterSrc}
            alt=""
            className="absolute inset-0 z-0 h-full w-full object-cover object-[center_20%]"
            width={1080}
            height={1920}
            priority
          />
          <LazyVideo
            ref={videoRef}
            className="absolute inset-0 z-[1] h-full w-full object-cover object-[center_20%]"
            src={heroVideoSrc}
            poster={heroPosterSrc}
            muted
            loop
            playsInline
            eager
          />
          <div className="absolute inset-0 z-[2] bg-gradient-to-t from-ink via-ink/30 to-ink/40" />
        </div>

        {/* Wordmark band: bottom 22% only, behind copy */}
        <p
          ref={wordRef}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] flex items-end justify-center text-center text-paper mix-blend-exclusion select-none opacity-35"
          style={{
            height: "22%",
            fontFamily: "var(--font-display)",
            fontWeight: 900,
            fontSize: "clamp(40px, 14vw, 180px)",
            lineHeight: 0.85,
            letterSpacing: "0.012em",
            textTransform: "uppercase",
          }}
          aria-hidden
        >
          UNBREAKABLES
        </p>

        <div
          className={cn(
            "absolute z-10 inset-x-3 sm:inset-x-4 md:inset-x-8",
            isMobile
              ? "top-20 bottom-4 flex flex-col justify-between gap-4"
              : "bottom-[max(1.5rem,24%)] flex flex-col gap-5 md:gap-6 md:flex-row md:items-end md:justify-between",
            !isMobile && isRTL && "md:flex-row-reverse"
          )}
          style={!isMobile ? { paddingTop: 32 } : undefined}
        >
          <div
            className={cn(
              isMobile ? "w-full" : "max-w-xl self-end",
              isRTL && "md:text-right"
            )}
          >
            <h1
              ref={headlineRef}
              className="text-paper mb-2 md:mb-3"
              style={{
                fontFamily: "var(--font-display)",
                fontWeight: 900,
                fontSize: "clamp(44px, 5.4vw, 96px)",
                lineHeight: 0.92,
                letterSpacing: "0.012em",
                textTransform: "uppercase",
              }}
            >
              {t.headline[language]}
            </h1>
            {/* Supporting lines sit above the wordmark band */}
            <button
              type="button"
              onClick={() => scrollTo("#products", { duration: 1.4 })}
              className={cn(
                "group inline-flex items-center gap-2 font-label text-[14px] font-medium tracking-[0.08em] uppercase text-paper/90 hover:text-paper mt-2 md:mt-3",
                isRTL && "flex-row-reverse"
              )}
            >
              <span>{productsLink}</span>
              <ArrowRight
                className={cn(
                  "h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1",
                  isRTL && "rotate-180 group-hover:-translate-x-1 group-hover:translate-x-0"
                )}
              />
            </button>
            {!isMobile && (
              <p className="font-label text-[14px] font-medium text-paper/90 max-w-md mt-2 tracking-[0.02em]">
                {quizCopy.underCard[language]}
              </p>
            )}
          </div>

          <div
            className={cn(
              "flex flex-col gap-3",
              isMobile ? "w-full" : "shrink-0",
              !isMobile && isRTL && "items-end"
            )}
          >
            <div
              className={cn(
                "flex items-center gap-3",
                isMobile ? "order-2" : "self-start md:self-end",
                isRTL && "flex-row-reverse"
              )}
            >
              <div className="h-8 w-8 md:h-9 md:w-9 rounded-full border-2 border-ink bg-paper overflow-hidden flex items-center justify-center shrink-0">
                <SmartImage
                  src={ASSETS.logo}
                  alt=""
                  className="h-5 w-5 md:h-6 md:w-6 object-contain"
                  width={24}
                  height={24}
                />
              </div>
              <p className="font-label text-[13px] font-medium tracking-[0.08em] uppercase text-paper">
                {quizCopy.socialProof[language]}
              </p>
            </div>

            <div ref={quizWrapRef} className={cn(isMobile && "hero-quiz w-full order-1")}>
              <QuizCard className={isMobile ? "max-w-none w-full" : undefined} compact={isMobile} />
            </div>

            {isMobile && (
              <p
                className={cn(
                  "font-label text-[14px] font-medium text-paper/90 order-3 tracking-[0.02em]",
                  isRTL && "text-right"
                )}
              >
                {quizCopy.underCard[language]}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
