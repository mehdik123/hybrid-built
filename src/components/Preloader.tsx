import { useEffect, useRef, useState } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { ASSETS } from "@/lib/constants";
import heroVideoSrc from "@/assets/hero-bg.mp4";
import heroPosterSrc from "@/assets/hero-poster.jpg";

const SESSION_KEY = "mehdi-preloader-seen-v1";

type PreloaderProps = {
  onComplete: () => void;
};

/**
 * ~2.8s first-visit preloader: ink + grain + video card + logo stroke,
 * expand into hero frame, mosaic UNBREAKABLES, then hand off.
 */
const Preloader = ({ onComplete }: PreloaderProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<SVGSVGElement>(null);
  const mosaicRef = useRef<HTMLDivElement>(null);
  const [skipped] = useState(() => {
    if (typeof window === "undefined") return true;
    if (prefersReducedMotion()) return true;
    return sessionStorage.getItem(SESSION_KEY) === "1";
  });

  useEffect(() => {
    if (skipped) {
      onComplete();
      return;
    }

    const root = rootRef.current;
    const card = cardRef.current;
    const logo = logoRef.current;
    const mosaic = mosaicRef.current;
    if (!root || !card || !logo || !mosaic) return;

    const path = logo.querySelector("path");
    const cells = mosaic.querySelectorAll<HTMLElement>("[data-cell]");

    const tl = gsap.timeline({
      defaults: { ease: "power2.inOut" },
      onComplete: () => {
        sessionStorage.setItem(SESSION_KEY, "1");
        onComplete();
      },
    });

    if (path) {
      const len = path.getTotalLength();
      gsap.set(path, {
        strokeDasharray: len,
        strokeDashoffset: len,
        fill: "transparent",
      });
      tl.to(path, { strokeDashoffset: 0, duration: 1 }, 0.15);
      tl.to(path, { fill: "#E7E6E2", duration: 0.3 }, "-=0.15");
    }

    tl.to(logo, { opacity: 0, duration: 0.35 }, "+=0.15");

    // Expand card toward inset hero frame
    tl.to(
      card,
      {
        width: "calc(100vw - var(--inset-frame) * 2)",
        height: "calc(100svh - var(--inset-frame) * 2)",
        borderRadius: 16,
        duration: 1.1,
        ease: "expo.inOut",
      },
      "-=0.1"
    );

    tl.fromTo(
      cells,
      { opacity: 0 },
      {
        opacity: 1,
        duration: 0.05,
        stagger: { amount: 0.7, from: "random" },
      },
      "-=0.35"
    );

    tl.to(root, { opacity: 0, duration: 0.45, ease: "power2.out" }, "+=0.15");

    return () => {
      tl.kill();
    };
  }, [skipped, onComplete]);

  if (skipped) return null;

  // Mosaic grid over UNBREAKABLES
  const cols = 18;
  const rows = 4;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-ink"
      data-surface="dark"
      aria-hidden
    >
      <div
        ref={cardRef}
        className="relative overflow-hidden bg-ink-2"
        style={{
          width: "30vw",
          height: "18vw",
          minWidth: 220,
          minHeight: 130,
          borderRadius: 16,
        }}
      >
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={heroVideoSrc}
          poster={heroPosterSrc}
          muted
          playsInline
          autoPlay
          loop
          preload="metadata"
        />
        <svg
          ref={logoRef}
          viewBox="0 0 280 48"
          className="absolute inset-0 m-auto w-[70%] h-auto mix-blend-exclusion text-paper"
          aria-hidden
        >
          <path
            d="M8 40 V8 H28 Q48 8 48 24 Q48 40 28 40 H8 Z M20 28 H28 Q36 28 36 24 Q36 20 28 20 H20 V28 Z M64 8 H108 V18 H76 V22 H104 V32 H76 V40 H64 V8 Z M124 8 H136 V28 L156 8 H170 L148 28 L172 40 H156 L136 28 V40 H124 V8 Z M188 8 H248 V18 H212 V22 H244 V30 H212 V40 H188 V8 Z"
            stroke="currentColor"
            strokeWidth="1.5"
            fill="transparent"
          />
        </svg>
      </div>

      <div
        ref={mosaicRef}
        className="pointer-events-none absolute bottom-[max(24px,var(--inset-frame))] left-[var(--inset-frame)] right-[var(--inset-frame)] overflow-hidden"
        aria-hidden
      >
        <div
          className="relative text-display-xl text-paper mix-blend-exclusion leading-none"
          style={{ fontSize: "clamp(48px, 22vw, 220px)" }}
        >
          <span className="opacity-0 select-none">UNBREAKABLES</span>
          <div
            className="absolute inset-0 grid"
            style={{
              gridTemplateColumns: `repeat(${cols}, 1fr)`,
              gridTemplateRows: `repeat(${rows}, 1fr)`,
            }}
          >
            {Array.from({ length: cols * rows }).map((_, i) => (
              <span
                key={i}
                data-cell
                className="overflow-hidden opacity-0"
                style={{
                  backgroundImage: "linear-gradient(currentColor, currentColor)",
                  WebkitBackgroundClip: "text",
                  color: "transparent",
                }}
              >
                <span
                  className="block text-paper"
                  style={{
                    fontSize: "clamp(48px, 22vw, 220px)",
                    lineHeight: 0.85,
                    fontFamily: "var(--font-display)",
                    fontWeight: 900,
                    textTransform: "uppercase",
                    transform: `translate(${-((i % cols) / cols) * 100}%, ${-(Math.floor(i / cols) / rows) * 100}%)`,
                    width: `${cols * 100}%`,
                    height: `${rows * 100}%`,
                  }}
                >
                  UNBREAKABLES
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <img src={ASSETS.logo} alt="" className="sr-only" />
    </div>
  );
};

export default Preloader;
