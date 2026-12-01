import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { quizCopy } from "@/content/quiz";
import QuizCard from "@/components/QuizCard";
import LazyVideo from "@/components/LazyVideo";
import SmartImage from "@/components/SmartImage";
import PillButton from "@/components/PillButton";
import { useLineReveal } from "@/motion/useLineReveal";
import { EXCLUSIVE_MEDIA_EVENT } from "@/motion/inView";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { ASSETS, IG_DM_URL } from "@/lib/constants";
import { cn } from "@/lib/utils";

const heroVideoSrc = "/hero-bg.mp4";
const heroPosterSrc = ASSETS.heroPoster;

/** "Sentence one. Sentence two." → two lines (also splits on the Arabic comma). */
const splitHeadline = (text: string): [string, string] => {
  const m = text.match(/^(.+?[.،,])\s+(.+)$/);
  return m ? [m[1], m[2]] : [text, ""];
};

const HeroSection = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.hero;
  const isMobile = useIsMobile();
  const rootRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const quizWrapRef = useRef<HTMLDivElement>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  useLineReveal(headlineRef, { mountDelay: 100 });

  // Background video: muted autoplay, paused off screen or while another video owns playback
  useEffect(() => {
    const video = videoRef.current;
    const root = rootRef.current;
    if (!video || !root) return;
    let cancelled = false;
    let inView = true;
    let yielded = false;

    const kick = async () => {
      if (cancelled || !inView || yielded || !video.paused) return;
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

    const onExclusive = (e: Event) => {
      yielded = (e as CustomEvent<string>).detail !== "hero";
      if (yielded) video.pause();
      else void kick();
    };
    window.addEventListener(EXCLUSIVE_MEDIA_EVENT, onExclusive);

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
      window.removeEventListener(EXCLUSIVE_MEDIA_EVENT, onExclusive);
      io.disconnect();
    };
  }, []);

  // Entrance: headline (line reveal), sub +0.15s, CTA row +0.25s, quiz +0.35s
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const media = mediaRef.current;
    const tweens: gsap.core.Tween[] = [];
    if (media) {
      tweens.push(gsap.fromTo(media, { scale: 1.06 }, { scale: 1, duration: 5, ease: "power1.out" }));
    }
    const stagger: Array<[HTMLElement | null, number]> = [
      [subRef.current, 0.25],
      [ctaRef.current, 0.35],
      [quizWrapRef.current, 0.45],
    ];
    stagger.forEach(([el, delay]) => {
      if (!el) return;
      tweens.push(
        gsap.fromTo(
          el,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, ease: "power3.out", delay, clearProps: "transform" }
        )
      );
    });
    return () => tweens.forEach((tw) => tw.kill());
  }, [isMobile]);

  const [lineA, lineB] = splitHeadline(t.headline[language]);
  const applyLabel = quizCopy.apply[language];

  const chip = (
    <div className={cn("flex items-center gap-2.5", isRTL && "flex-row-reverse justify-end")}>
      <span className="h-8 w-8 rounded-full border-2 border-ink bg-paper overflow-hidden flex items-center justify-center shrink-0">
        <SmartImage src={ASSETS.logo} alt="" className="h-5 w-5 object-contain" width={20} height={20} />
      </span>
      <span className="font-label text-[13px] font-medium tracking-[0.08em] uppercase text-paper">
        {quizCopy.socialProof[language]}
      </span>
    </div>
  );

  const headline = (
    <h1
      ref={headlineRef}
      className={cn("hero-h1 text-paper", isMobile ? "hero-h1--mobile" : "hero-h1--desktop")}
    >
      <span className="block">{lineA}</span>
      {lineB ? <span className="block">{lineB}</span> : null}
    </h1>
  );

  return (
    <section ref={rootRef} data-nav-theme="dark" className="relative flex flex-col bg-ink">
      <div
        className={cn("inset-frame flex flex-col", isMobile ? "hero-frame--mobile" : "hero-frame--desktop")}
      >
        <div ref={mediaRef} className="absolute inset-0">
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
        </div>

        {isMobile ? (
          <>
            <div className="hero-scrim--mobile absolute inset-0 z-[2] pointer-events-none" aria-hidden />
            <div className={cn("relative z-10 flex flex-1 flex-col px-4 pt-[88px] pb-4", isRTL && "text-right")}>
              <div>
                {headline}
                <div className="mt-4">{chip}</div>
              </div>

              <div className="flex-1 min-h-8" aria-hidden />

              <div className="flex flex-col gap-3">
                {!quizOpen ? (
                  <p ref={subRef} className="hero-sub text-paper/90 line-clamp-2">
                    {t.subhead[language]}
                  </p>
                ) : null}
                <div ref={ctaRef}>
                  <PillButton
                    href={IG_DM_URL}
                    label={applyLabel}
                    variant="ink"
                    magnetic={false}
                    className="w-full justify-center !bg-crimson !border-crimson !text-paper"
                    target="_blank"
                    rel="noopener noreferrer"
                  />
                </div>
                <div ref={quizWrapRef} className="hero-quiz">
                  {quizOpen ? (
                    <QuizCard className="max-w-none w-full" compact />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setQuizOpen(true)}
                      aria-expanded={quizOpen}
                      className={cn(
                        "w-full min-h-[48px] rounded-media border border-paper/15 bg-[rgba(10,10,10,0.82)] px-4 py-3",
                        "flex items-center justify-between gap-3 font-label text-[13px] font-medium tracking-[0.02em] text-paper",
                        isRTL && "flex-row-reverse text-right"
                      )}
                    >
                      <span>{quizCopy.openRow[language]}</span>
                      <ChevronDown className="h-4 w-4 shrink-0 text-crimson-ui" aria-hidden />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div
              className={cn(
                "absolute inset-0 z-[2] pointer-events-none",
                isRTL ? "hero-scrim--side-rtl" : "hero-scrim--side"
              )}
              aria-hidden
            />
            <div className="hero-scrim--bottom absolute inset-0 z-[2] pointer-events-none" aria-hidden />

            <div
              className={cn("hero-copy absolute z-10 bottom-12", isRTL ? "right-8 text-right" : "left-8")}
            >
              {headline}
              <p ref={subRef} className="hero-sub mt-5 text-paper/90 max-w-[52ch]">
                {t.subhead[language]}
              </p>
              <div
                ref={ctaRef}
                className={cn("mt-6 flex items-center gap-5", isRTL && "flex-row-reverse justify-end")}
              >
                <PillButton
                  href={IG_DM_URL}
                  label={applyLabel}
                  variant="ink"
                  className="!bg-crimson !border-crimson !text-paper"
                  target="_blank"
                  rel="noopener noreferrer"
                />
                {chip}
              </div>
            </div>

            <div
              ref={quizWrapRef}
              className={cn("absolute z-10 bottom-12 w-[380px]", isRTL ? "left-8" : "right-8")}
            >
              <QuizCard className="!max-w-none w-full" helper={quizCopy.underCard[language]} />
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default HeroSection;
