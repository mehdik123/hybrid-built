import { useEffect, useLayoutEffect, useRef } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import { quizCopy } from "@/content/quiz";
import LazyVideo from "@/components/LazyVideo";
import SmartImage from "@/components/SmartImage";
import PillButton from "@/components/PillButton";
import { useLineReveal } from "@/motion/useLineReveal";
import { EXCLUSIVE_MEDIA_EVENT } from "@/motion/inView";
import { gsap, SplitText, registerGsap, prefersReducedMotion } from "@/lib/gsap";
import { ASSETS, IG_DM_URL } from "@/lib/constants";

const heroVideoSrc = "/hero-bg.mp4";
const heroPosterSrc = ASSETS.heroPoster;

/** "Sentence one. Sentence two." → two lines (also splits after the Arabic comma). */
const splitHeadline = (text: string): [string, string] => {
  const m = text.match(/^(.+?[.،,])\s+(.+)$/);
  return m ? [m[1], m[2]] : [text, ""];
};

/** Wrap the accent tail of a line in <em> (crimson, solid). */
const withAccent = (line: string, accent: string) => {
  const i = line.toLowerCase().lastIndexOf(accent.toLowerCase());
  if (i < 0) return line;
  return (
    <>
      {line.slice(0, i)}
      <em>{line.slice(i)}</em>
    </>
  );
};

const HeroSection = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.hero;
  const rootRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const visualRef = useRef<HTMLDivElement>(null);
  const enteredRef = useRef(false);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const frameInRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const wordInnerRef = useRef<HTMLSpanElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useLineReveal(headlineRef, { mountDelay: 100, duration: 1, stagger: 0.08 });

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

  // Entrance (first mount only) and scroll-out. Transform and opacity only.
  // A language switch rebuilds the scroll timeline but never replays the entrance or re-hides text:
  // the wordmark never changes text, so its letters are left as they are.
  useLayoutEffect(() => {
    registerGsap();
    const root = rootRef.current;
    const text = textRef.current;
    const visual = visualRef.current;
    const frame = frameRef.current;
    const frameIn = frameInRef.current;
    const word = wordRef.current;
    const wordInner = wordInnerRef.current;
    if (!root || !text || !visual || !frame || !frameIn || !word || !wordInner || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      if (!enteredRef.current) {
        enteredRef.current = true;
        gsap.fromTo(
          frame,
          { scale: 0.96, opacity: 0 },
          { scale: 1, opacity: 1, duration: 1.1, ease: "expo.out", clearProps: "transform,opacity" }
        );
        gsap.from(eyebrowRef.current, { y: 20, opacity: 0, duration: 0.8, ease: "power3.out", delay: 0.25 });
        gsap.from(subRef.current, { y: 20, opacity: 0, duration: 0.8, ease: "power3.out", delay: 0.25 });
        gsap.from(ctaRef.current, { y: 20, opacity: 0, duration: 0.8, ease: "power3.out", delay: 0.35 });

        const split = SplitText.create(wordInner, { type: "chars", mask: "chars" });
        gsap.fromTo(
          split.chars,
          { yPercent: 100 },
          {
            yPercent: 0,
            duration: 1,
            ease: "power4.out",
            stagger: 0.03,
            delay: 0.5,
            // leave the wordmark as one plain text node afterwards
            onComplete: () => split.revert(),
          }
        );
      }

      // Scroll-out (no pin)
      const sign = isRTL ? -1 : 1;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });
      tl.to(text, { yPercent: -20, opacity: 0.3 }, 0)
        .to(visual, { yPercent: -8 }, 0)
        .to(frameIn, { scale: 1.04 }, 0)
        .to(wordInner, { xPercent: -8 * sign }, 0);
    }, root);

    return () => ctx.revert();
    // Entrance runs once via enteredRef. Rebuild scrub only when reading direction flips.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRTL]);

  const [lineA, lineB] = splitHeadline(t.headline[language]);
  const accent = t.accent[language];

  return (
    <section ref={rootRef} data-nav-theme="dark" className="hx" aria-label={t.label[language]}>
      <div className="hx-main">
      <div className="hx-grid">
        <div ref={textRef} className="hx-text">
          <p ref={eyebrowRef} className="eyebrow hx-eyebrow">
            {t.eyebrow[language]}
          </p>
          <h1 key={language} ref={headlineRef} className="hx-h1">
            <span className="hx-line">{withAccent(lineA, accent)}</span>
            {lineB ? <span className="hx-line">{withAccent(lineB, accent)}</span> : null}
          </h1>
          <p ref={subRef} className="hx-sub text-lead">
            {t.subhead[language]}
          </p>
          <div ref={ctaRef}>
            <PillButton
              href={IG_DM_URL}
              label={quizCopy.apply[language]}
              className="hx-cta"
              target="_blank"
              rel="noopener noreferrer"
            />
          </div>
        </div>

        <div ref={visualRef} className="hx-visual">
          <div ref={frameRef} className="hx-frame">
            <div ref={frameInRef} className="hx-frame-in">
              <SmartImage src={heroPosterSrc} alt="" width={1080} height={1920} priority className="hx-media" />
              <LazyVideo
                ref={videoRef}
                className="hx-media"
                src={heroVideoSrc}
                poster={heroPosterSrc}
                muted
                loop
                playsInline
                eager
              />
            </div>
          </div>
        </div>
      </div>

      <div ref={wordRef} className="hx-wm" aria-hidden="true">
        <span ref={wordInnerRef} key={language} className="hx-wm-text">
          UNBREAKABLES
        </span>
      </div>
      </div>
    </section>
  );
};

export default HeroSection;
