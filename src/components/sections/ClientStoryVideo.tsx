import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { ASSETS } from "@/lib/constants";
import LazyVideo from "@/components/LazyVideo";
import { Flip, gsap, prefersReducedMotion, isTouchDevice, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const ClientStoryVideo = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.proof.voice;
  const wrapRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isTouchDevice() || !wrapRef.current || !cursorRef.current) return;
    const section = wrapRef.current;
    const cursor = cursorRef.current;
    const xTo = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
    const yTo = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
    gsap.set(cursor, { opacity: 0, scale: 0 });

    const onMove = (e: MouseEvent) => {
      const r = section.getBoundingClientRect();
      xTo(e.clientX - r.left - 48);
      yTo(e.clientY - r.top - 48);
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

  const openFullscreen = () => {
    registerGsap();
    const card = cardRef.current;
    const video = videoRef.current;
    if (!card) return;

    if (prefersReducedMotion()) {
      setOpen(true);
      void video?.play();
      return;
    }

    const state = Flip.getState(card);
    setOpen(true);
    requestAnimationFrame(() => {
      Flip.from(state, {
        duration: 0.9,
        ease: "expo.inOut",
        absolute: true,
        onComplete: () => {
          if (video) {
            video.muted = false;
            video.controls = true;
            void video.play();
          }
        },
      });
    });
  };

  const closeFullscreen = () => {
    const card = cardRef.current;
    const video = videoRef.current;
    video?.pause();
    if (video) {
      video.muted = true;
      video.controls = false;
    }
    if (!card || prefersReducedMotion()) {
      setOpen(false);
      return;
    }
    const state = Flip.getState(card);
    setOpen(false);
    requestAnimationFrame(() => {
      Flip.from(state, { duration: 0.7, ease: "expo.inOut", absolute: true });
    });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section
      ref={wrapRef}
      data-nav-theme="dark"
      className="surface-ink relative py-10 md:py-14"
      id="video-testimonial"
    >
      {!isTouchDevice() ? (
        <div
          ref={cursorRef}
          className="pointer-events-none absolute z-20 hidden md:flex h-24 w-24 items-center justify-center rounded-full bg-crimson text-paper font-label text-[11px] tracking-[0.16em] uppercase opacity-0 scale-0"
          aria-hidden
        >
          PLAY
        </div>
      ) : null}

      <button
        ref={cardRef}
        type="button"
        onClick={open ? closeFullscreen : openFullscreen}
        className={cn(
          "inset-frame relative mx-auto block w-[calc(100%-var(--inset-frame)*2)] overflow-hidden text-left group",
          open &&
            "!fixed !inset-0 !m-0 !w-screen !h-screen !rounded-none z-[120] cursor-default"
        )}
        aria-label={t.cta[language]}
      >
        <div className="relative aspect-[16/10] md:aspect-[21/9] max-h-[80vh] w-full h-full bg-ink mx-auto">
          <LazyVideo
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            poster={ASSETS.testimonialCover}
            src={ASSETS.testimonialVideo}
            webmSrc={ASSETS.testimonialVideoWebm}
            muted
            playsInline
            loop={!open}
            autoPlay={false}
          />
          {!open && (
            <div
              className="pointer-events-none absolute inset-0 z-[1]"
              style={{
                background: "linear-gradient(to top, rgba(10,10,10,0.7), transparent 45%)",
              }}
            />
          )}
          {!open && (
            <>
              <p
                className={cn(
                  "absolute bottom-6 left-6 md:bottom-10 md:left-10 text-display-l md:text-display-xl text-paper z-10 max-w-[90%]",
                  isRTL && "left-auto right-6 md:right-10 text-right"
                )}
              >
                {t.title[language]}
              </p>
              <span className="absolute inset-0 flex items-center justify-center z-10">
                <span className="flex h-24 w-24 items-center justify-center rounded-full bg-paper text-ink transition-transform duration-300 group-hover:scale-[1.06]">
                  <span
                    className="ml-1 block border-y-[10px] border-y-transparent border-l-[16px] border-l-ink"
                    aria-hidden
                  />
                </span>
              </span>
            </>
          )}
          {open && (
            <span
              className="absolute top-5 end-5 z-20 h-10 w-10 rounded-full border border-paper/40 text-paper flex items-center justify-center"
              onClick={(e) => {
                e.stopPropagation();
                closeFullscreen();
              }}
              role="presentation"
            >
              ✕
            </span>
          )}
        </div>
      </button>
    </section>
  );
};

export default ClientStoryVideo;
