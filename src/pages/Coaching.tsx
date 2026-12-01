import { Suspense, lazy, useEffect } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/sections/HeroSection";
import LanguageSelectorModal from "@/components/LanguageSelectorModal";
import StickyApplyButton from "@/components/StickyApplyButton";
import { QuizProvider } from "@/contexts/QuizContext";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { refreshScrollAfterLoad } from "@/lib/refreshScroll";
import { bindRevealSafetyNet } from "@/motion/revealRegistry";

const CoachingBelowFold = lazy(() => import("@/pages/CoachingBelowFold"));

/** Approximate height of everything below the hero so the chunk swap doesn't jump. */
const BELOW_FOLD_MIN = 6200;

/** 1-on-1 online coaching sales funnel — Grind motion system */
const Coaching = () => {
  const { scrollTo, lenis } = useSmoothScroll();

  useEffect(() => {
    refreshScrollAfterLoad();
  }, []);

  useEffect(() => {
    return bindRevealSafetyNet(() => Boolean(lenis?.isScrolling));
  }, [lenis]);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const timer = window.setTimeout(() => {
      scrollTo(hash, { duration: 1.4 });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [scrollTo]);

  // Start loading the below-fold chunk immediately after first paint
  useEffect(() => {
    const start = () => {
      void import("@/pages/CoachingBelowFold");
    };
    if ("requestAnimationFrame" in window) {
      requestAnimationFrame(() => requestAnimationFrame(start));
    } else {
      window.setTimeout(start, 0);
    }
  }, []);

  return (
    <QuizProvider>
      <main className="min-h-screen bg-ink relative">
        <LanguageSelectorModal />
        <Header variant="coaching" />
        <HeroSection />
        <Suspense
          fallback={
            <div className="w-full bg-ink" style={{ minHeight: BELOW_FOLD_MIN }} aria-hidden />
          }
        >
          <CoachingBelowFold />
        </Suspense>
        <StickyApplyButton />
      </main>
    </QuizProvider>
  );
};

export default Coaching;
