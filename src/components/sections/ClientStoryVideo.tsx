import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { ASSETS } from "@/lib/constants";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const playLabel = {
  en: "Play the client story",
  fr: "Lire l’histoire client",
  ar: "شوف رأيهم",
} as const;

const ClientStoryVideo = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.proof.voice;
  const { lenis } = useSmoothScroll();
  const playBtnRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [open, setOpen] = useState(false);
  const titleId = useId();

  const openLightbox = () => {
    setOpen(true);
  };

  const closeLightbox = () => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      if (video.ended) video.currentTime = 0;
    }
    setOpen(false);
    requestAnimationFrame(() => playBtnRef.current?.focus());
  };

  // Lock scroll + focus trap while open
  useEffect(() => {
    if (!open) return;
    registerGsap();
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    lenis?.stop();

    const modal = modalRef.current;
    const video = videoRef.current;
    const backdrop = modal?.querySelector<HTMLElement>("[data-lightbox-backdrop]");
    const panel = modal?.querySelector<HTMLElement>("[data-lightbox-panel]");

    if (prefersReducedMotion()) {
      if (backdrop) gsap.set(backdrop, { opacity: 1 });
      if (panel) gsap.set(panel, { opacity: 1, scale: 1 });
    } else {
      if (backdrop) gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: "power2.out" });
      if (panel) {
        gsap.fromTo(
          panel,
          { opacity: 0, scale: 0.96 },
          { opacity: 1, scale: 1, duration: 0.35, ease: "power3.out" }
        );
      }
    }

    if (video) {
      video.muted = false;
      video.controls = true;
      void video.play().catch(() => undefined);
    }

    const focusables = () =>
      Array.from(
        modal?.querySelectorAll<HTMLElement>(
          'button, [href], video, [tabindex]:not([tabindex="-1"])'
        ) ?? []
      ).filter((el) => !el.hasAttribute("disabled"));

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeLightbox();
        return;
      }
      if (e.key !== "Tab" || !modal) return;
      const nodes = focusables();
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    // Focus close button for keyboard users
    modal?.querySelector<HTMLButtonElement>("[data-lightbox-close]")?.focus();

    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prevOverflow;
      lenis?.start();
    };
    // closeLightbox is stable enough for this effect's lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lenis]);

  const card = (
    <button
      ref={playBtnRef}
      type="button"
      onClick={openLightbox}
      className="group relative mx-auto block w-full overflow-hidden rounded-[16px] bg-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-crimson max-md:h-auto max-md:max-w-full md:h-[min(78vh,720px)] md:max-w-[min(100%,calc(min(78vh,720px)*9/16))]"
      style={{ aspectRatio: "9 / 16" }}
      aria-label={playLabel[language]}
      aria-haspopup="dialog"
    >
      <img
        src={ASSETS.testimonialCover}
        alt=""
        width={720}
        height={1280}
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
        decoding="async"
      />
      <span className="absolute inset-0 z-[1] flex items-center justify-center">
        <span className="flex h-[88px] w-[88px] items-center justify-center rounded-full bg-paper text-ink transition-transform duration-300 group-hover:scale-[1.06]">
          <span
            className="ml-1 block border-y-[11px] border-y-transparent border-l-[18px] border-l-ink"
            aria-hidden
          />
        </span>
      </span>
    </button>
  );

  const lightbox =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="fixed inset-0 z-[200] flex items-center justify-center"
            style={{ overscrollBehavior: "contain" }}
          >
            <button
              type="button"
              data-lightbox-backdrop
              className="absolute inset-0 bg-ink/94 border-0 cursor-default"
              aria-label="Close"
              onClick={closeLightbox}
            />
            <div
              data-lightbox-panel
              className="relative z-[1] flex flex-col items-center"
              style={{
                height: "min(92vh, 1280px)",
                maxWidth: "92vw",
                aspectRatio: "9 / 16",
                width: "auto",
              }}
            >
              <p id={titleId} className="sr-only">
                {t.title[language]}
              </p>
              <button
                type="button"
                data-lightbox-close
                onClick={closeLightbox}
                className="absolute z-[2] h-11 w-11 rounded-full border border-paper/40 bg-ink/60 text-paper flex items-center justify-center"
                style={{
                  top: "max(12px, env(safe-area-inset-top))",
                  insetInlineEnd: "max(12px, env(safe-area-inset-right))",
                }}
                aria-label="Close"
              >
                ✕
              </button>
              <video
                ref={videoRef}
                className="h-full w-full rounded-[12px] bg-ink object-contain"
                poster={ASSETS.testimonialCover}
                playsInline
                controls
                preload="none"
              >
                <source src={ASSETS.testimonialVideoWebm} type="video/webm" />
                <source src={ASSETS.testimonialVideo} type="video/mp4" />
              </video>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <section
      data-nav-theme="dark"
      className="surface-ink relative py-10 md:py-14 px-[clamp(1.25rem,4vw,3.5rem)]"
      id="video-testimonial"
    >
      <div className="container-tight">
        {/* Mobile: title above card */}
        <div className={cn("mb-6 md:hidden", isRTL && "text-right")}>
          <p className="eyebrow text-crimson-ui mb-3">{t.tag[language]}</p>
          <h2 className="text-display-xl text-paper">{t.title[language]}</h2>
          <p className="mt-3 text-body-l text-paper/75 max-w-md">{t.line[language]}</p>
        </div>

        <div
          className={cn(
            "grid gap-8 lg:gap-14 items-center",
            "md:grid-cols-2"
          )}
        >
          <div
            className={cn(
              "flex justify-center md:justify-start",
              "max-md:mx-auto max-md:w-[min(78vw,340px)]"
            )}
          >
            {card}
          </div>

          <div className={cn("hidden md:block", isRTL && "text-right md:order-first")}>
            <p className="eyebrow text-crimson-ui mb-4">{t.tag[language]}</p>
            <h2 className="text-display-xl text-paper">{t.title[language]}</h2>
            <p className="mt-5 text-body-l text-paper/75 max-w-md">{t.line[language]}</p>
          </div>
        </div>
      </div>
      {lightbox}
    </section>
  );
};

export default ClientStoryVideo;
