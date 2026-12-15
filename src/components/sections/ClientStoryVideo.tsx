import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { ASSETS } from "@/lib/constants";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { useMotionMode } from "@/hooks/useMotionMode";
import { useIsMobile } from "@/hooks/useMediaQuery";
import { claimExclusiveMedia, observeInView } from "@/motion/inView";
import { gsap, ScrollTrigger, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import { PRELOAD_DONE_EVENT, imagesPreloaded } from "@/lib/preload";
import { isAudioUnlocked, onAudioUnlocked } from "@/lib/audioUnlock";

const VIDEO_SRC = ASSETS.testimonialVideo;
const BACKDROP_SRC = "/testimonial-backdrop.webp";
/** Fractions of the pinned scroll distance. */
const GROW_END = 0.35;
const SHRINK_START = 0.85;
/** Height of the mobile bottom bar (StickyApplyButton); the controls sit above it. */
const MOBILE_BAR_PX = 88;

const copy = {
  play: { en: "Play", fr: "Lecture", ar: "تشغيل" },
  pause: { en: "Pause", fr: "Pause", ar: "إيقاف" },
  watch: { en: "Play the client story", fr: "Lire l’histoire client", ar: "شوف رأيهم" },
} as const;

const ClientStoryVideo = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.proof.voice;
  const { reduced } = useMotionMode();
  const isMobile = useIsMobile();
  const { scrollTo } = useSmoothScroll();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLImageElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const fullRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  // The element starts with preload="none" and asks for metadata once images are preloaded. The full ~28MB download
  // starts a few screens before the stage, so it is ready by the time the user gets here.
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;
    // Metadata is requested once the page's images have finished preloading, so the first
    // seconds of load stay free for the hero (the file's index can cost a few MB over 4G).
    const askMetadata = () => {
      if (video.preload !== "none") return;
      video.preload = "metadata";
      video.load();
    };
    if (imagesPreloaded()) askMetadata();
    else window.addEventListener(PRELOAD_DONE_EVENT, askMetadata, { once: true });
    const stop = observeInView(
      section,
      (near) => {
        if (!near || video.preload === "auto") return;
        video.preload = "auto";
        video.load();
      },
      "2600px 0px"
    );
    return () => {
      window.removeEventListener(PRELOAD_DONE_EVENT, askMetadata);
      stop();
    };
  }, [reduced, isMobile]);

  // Video state → React only on play/pause events (not per frame); progress line via ref
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const bar = barRef.current;
    const tick = () => {
      if (bar && video.duration) bar.style.transform = `scaleX(${video.currentTime / video.duration})`;
    };
    const onPlay = () => {
      setPlaying(true);
      gsap.ticker.add(tick);
    };
    const onPause = () => {
      setPlaying(false);
      gsap.ticker.remove(tick);
      tick();
    };
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onPause);
    return () => {
      gsap.ticker.remove(tick);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onPause);
    };
  }, [reduced, isMobile]);

  const unlockSoundRef = useRef<(() => void) | null>(null);

  // Prefer sound. If the browser blocks unmuted autoplay (common on first phone visit),
  // play muted for continuity, then unmute as soon as a real user gesture unlocks audio.
  // Never put `muted` in JSX — a React re-render would force-mute the element again.
  const startPlayback = async () => {
    const video = videoRef.current;
    if (!video) return;
    claimExclusiveMedia("testimonial");
    video.playsInline = true;
    unlockSoundRef.current?.();
    unlockSoundRef.current = null;

    const playUnmuted = async () => {
      video.muted = false;
      await video.play();
    };

    try {
      await playUnmuted();
    } catch {
      video.muted = true;
      await video.play().catch(() => undefined);
      unlockSoundRef.current = onAudioUnlocked(() => {
        if (!fullRef.current || !videoRef.current) return;
        const v = videoRef.current;
        v.muted = false;
        if (v.paused) void v.play().catch(() => undefined);
      });
      // If a gesture already happened (language pick, CTA, etc.), unmute now.
      if (isAudioUnlocked()) {
        video.muted = false;
      }
    }
  };

  const stopPlayback = () => {
    unlockSoundRef.current?.();
    unlockSoundRef.current = null;
    videoRef.current?.pause();
    claimExclusiveMedia("hero");
  };

  // Pinned grow → hold → shrink
  useEffect(() => {
    registerGsap();
    const stage = stageRef.current;
    const wrap = wrapRef.current;
    const title = titleRef.current;
    const controls = controlsRef.current;
    if (!stage || !wrap || !title || !controls || prefersReducedMotion()) return;
    const backdrop = backdropRef.current;
    const mobile = window.matchMedia("(max-width: 767px)").matches;

    const vh = () => stage.clientHeight;
    const vw = () => stage.clientWidth;
    // Card scale: desktop 72vh tall; mobile 78vw wide, starting just under the title block
    const cardTop = () => title.offsetTop + title.offsetHeight + 16;
    const s0 = () => (mobile ? Math.min(0.78, (vh() - cardTop() - 20) / vh()) : 0.72);
    const x0 = () => (mobile ? 0 : vw() * 0.2 * (isRTL ? -1 : 1));
    const y0 = () => (mobile ? cardTop() - (vh() * (1 - s0())) / 2 : 0);
    const r0 = () => 16 / s0();

    gsap.set(wrap, { xPercent: -50, yPercent: -50, transformOrigin: "50% 50%" });
    gsap.set(controls, { autoAlpha: 0 });

    const setFull = (full: boolean) => {
      if (full === fullRef.current) return;
      fullRef.current = full;
      if (full) document.documentElement.dataset.stage = "video";
      else delete document.documentElement.dataset.stage;
      gsap.to(controls, { autoAlpha: full ? 1 : 0, duration: 0.25, overwrite: true });
      if (full) void startPlayback();
      else stopPlayback();
    };

    // Hysteresis so play/pause is not toggled every scrub frame near the thresholds.
    let holdArmed = false;
    const syncHold = (p: number) => {
      if (!holdArmed && p >= GROW_END && p <= SHRINK_START) {
        holdArmed = true;
        setFull(true);
      } else if (holdArmed && (p < GROW_END - 0.04 || p > SHRINK_START + 0.04)) {
        holdArmed = false;
        setFull(false);
      }
    };

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: stage,
        pin: true,
        start: "top top",
        end: mobile ? "+=95%" : "+=115%",
        scrub: 1,
        anticipatePin: 1,
        refreshPriority: 2,
        invalidateOnRefresh: true,
        onToggle: (self) => {
          wrap.style.willChange = self.isActive ? "transform" : "";
        },
        onUpdate: (self) => {
          syncHold(self.progress);
        },
        onLeave: () => {
          holdArmed = false;
          setFull(false);
        },
        onLeaveBack: () => {
          holdArmed = false;
          setFull(false);
        },
      },
    });

    tl.fromTo(
      wrap,
      { scale: s0, x: x0, y: y0, borderRadius: r0 },
      { scale: 1, x: 0, y: 0, borderRadius: 0, duration: GROW_END, ease: "power2.inOut" },
      0
    )
      .fromTo(title, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -24, duration: 0.2 }, 0)
      .to({}, { duration: SHRINK_START - GROW_END }, GROW_END)
      .to(
        wrap,
        { scale: s0, x: x0, y: y0, borderRadius: r0, duration: 1 - SHRINK_START, ease: "power2.inOut" },
        SHRINK_START
      )
      .to(title, { autoAlpha: 1, y: 0, duration: 1 - SHRINK_START }, SHRINK_START);
    if (backdrop && !mobile) {
      tl.fromTo(backdrop, { opacity: 0 }, { opacity: 0.35, duration: GROW_END }, 0).to(
        backdrop,
        { opacity: 0, duration: 1 - SHRINK_START },
        SHRINK_START
      );
    }

    stRef.current = tl.scrollTrigger ?? null;
    return () => {
      stRef.current = null;
      fullRef.current = false;
      delete document.documentElement.dataset.stage;
      tl.scrollTrigger?.kill();
      tl.kill();
      gsap.set([wrap, title, controls], { clearProps: "all" });
      if (backdrop) gsap.set(backdrop, { clearProps: "opacity" });
      videoRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, isMobile, isRTL]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      claimExclusiveMedia("testimonial");
      video.muted = false;
      void video.play().catch(() => undefined);
    } else video.pause();
  };

  // Tapping the card scrolls to the "hold" position where it plays full screen
  const goFull = () => {
    const st = stRef.current;
    if (!st || fullRef.current) return;
    scrollTo(st.start + (st.end - st.start) * 0.5, { duration: 1 });
  };

  const titleBlock = (
    <>
      <p className="eyebrow text-paper/70 mb-3 md:mb-4">{t.tag[language]}</p>
      <h2 className={cn("text-paper", isMobile ? "text-display-l" : "text-display-xl")}>{t.title[language]}</h2>
      {!isMobile ? <p className="text-lead mt-5">{t.line[language]}</p> : null}
    </>
  );

  if (reduced) {
    return (
      <section
        ref={sectionRef}
        id="video-testimonial"
        data-nav-theme="dark"
        className="surface-ink relative section-padding px-[clamp(1.25rem,4vw,3.5rem)]"
      >
        <div className="container-tight grid gap-8 lg:gap-14 items-center md:grid-cols-2">
          <div className={cn(isRTL && "text-right md:order-last")}>{titleBlock}</div>
          <div className="mx-auto w-[min(78vw,340px)] md:w-auto md:h-[min(78vh,720px)] aspect-[9/16] overflow-hidden rounded-[16px] bg-ink">
            <video
              ref={videoRef}
              className="h-full w-full object-cover"
              poster={ASSETS.testimonialCover}
              playsInline
              controls
              src={VIDEO_SRC}
              preload="none"
              aria-label={copy.watch[language]}
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} id="video-testimonial" data-nav-theme="dark" className="surface-ink relative">
      <div ref={stageRef} className="relative h-[100svh] overflow-hidden bg-ink">
        {!isMobile ? (
          <img
            ref={backdropRef}
            src={BACKDROP_SRC}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full object-cover opacity-0"
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
          />
        ) : null}

        <div
          ref={titleRef}
          className={cn(
            "absolute z-[1]",
            isMobile
              ? "inset-x-5 top-[72px]"
              : cn(
                  "inset-y-0 flex w-[38%] flex-col justify-center",
                  isRTL ? "right-[8%] text-right" : "left-[8%]"
                ),
            isMobile && isRTL && "text-right"
          )}
        >
          {titleBlock}
        </div>

        <div
          ref={wrapRef}
          className={cn(
            "absolute left-1/2 top-1/2 z-[2] overflow-hidden bg-ink rounded-[16px]",
            isMobile ? "h-[100svh] w-screen" : "h-[100svh] aspect-[9/16]"
          )}
          onClick={goFull}
        >
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            poster={ASSETS.testimonialCover}
            playsInline
            loop={false}
            src={VIDEO_SRC}
            preload="none"
            aria-label={t.mediaLabel[language]}
            onClick={(e) => {
              if (!fullRef.current) return;
              e.stopPropagation();
              togglePlay();
            }}
          />
        </div>

        {/* Controls sit over the full-size video area, outside the scaled wrapper */}
        <div
          ref={controlsRef}
          className={cn(
            "pointer-events-none absolute left-1/2 top-1/2 z-[3] -translate-x-1/2 -translate-y-1/2",
            isMobile ? "h-[100svh] w-screen" : "h-[100svh] aspect-[9/16]"
          )}
        >
          <div
            className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-4"
            style={{
              paddingBottom: isMobile
                ? `calc(${20 + MOBILE_BAR_PX}px + env(safe-area-inset-bottom))`
                : "calc(20px + env(safe-area-inset-bottom))",
            }}
            dir="ltr"
          >
            <button
              type="button"
              onClick={togglePlay}
              className="pointer-events-auto h-11 w-11 rounded-full bg-ink/70 text-paper flex items-center justify-center"
              aria-label={playing ? copy.pause[language] : copy.play[language]}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
            </button>
          </div>
          <div
            className="absolute inset-x-0 h-[2px] bg-paper/20"
            style={{ bottom: isMobile ? MOBILE_BAR_PX : 0 }}
          >
            <div ref={barRef} className="h-full w-full origin-left bg-paper" style={{ transform: "scaleX(0)" }} />
          </div>
        </div>
      </div>
    </section>
  );
};

export default ClientStoryVideo;
