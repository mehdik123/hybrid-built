import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/sections/HeroSection";
import Preloader from "@/components/Preloader";
import LanguageSelectorModal from "@/components/LanguageSelectorModal";
import StickyApplyButton from "@/components/StickyApplyButton";
import { QuizProvider } from "@/contexts/QuizContext";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { refreshScrollAfterLoad, refreshScrollTriggers } from "@/lib/refreshScroll";

const ResultsSlider = lazy(() => import("@/components/sections/ResultsSlider"));
const ClientStoryVideo = lazy(() => import("@/components/sections/ClientStoryVideo"));
const StatementScene = lazy(() => import("@/components/sections/StatementScene"));
const CoachingRows = lazy(() => import("@/components/sections/CoachingRows"));
const AppPhonesSection = lazy(() => import("@/components/sections/AppPhonesSection"));
const EntryProductsSection = lazy(() => import("@/components/sections/EntryProductsSection"));
const StatsCards = lazy(() => import("@/components/sections/StatsCards"));
const MarqueeBand = lazy(() => import("@/components/sections/MarqueeBand"));
const MyStorySection = lazy(() => import("@/components/sections/MyStorySection"));
const FAQSection = lazy(() => import("@/components/sections/FAQSection"));
const FinalCTASection = lazy(() => import("@/components/sections/FinalCTASection"));
const Footer = lazy(() => import("@/components/sections/Footer"));

const SectionLoader = () => (
  <div className="min-h-[120px] w-full flex items-center justify-center bg-ink" aria-hidden>
    <div
      className="w-5 h-5 border border-white/20 border-t-crimson animate-spin"
      style={{ animationDuration: "0.8s" }}
    />
  </div>
);

/** 1-on-1 online coaching sales funnel — Grind motion system */
const Coaching = () => {
  const { scrollTo } = useSmoothScroll();
  const [introReady, setIntroReady] = useState(false);

  const onPreloaderDone = useCallback(() => {
    setIntroReady(true);
    refreshScrollTriggers();
  }, []);

  useEffect(() => {
    refreshScrollAfterLoad();
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) {
      scrollTo(0, { immediate: true });
      return;
    }
    if (!introReady) return;
    const timer = window.setTimeout(() => {
      scrollTo(hash, { duration: 1.4 });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [scrollTo, introReady]);

  return (
    <QuizProvider>
      <main className="min-h-screen bg-ink relative">
        <Preloader onComplete={onPreloaderDone} />
        <LanguageSelectorModal />
        <Header variant="coaching" />
        <HeroSection introReady={introReady} />
        <Suspense fallback={<SectionLoader />}>
          <ResultsSlider />
          <ClientStoryVideo />
          <StatementScene />
          <CoachingRows />
          <AppPhonesSection />
          <EntryProductsSection />
          <StatsCards />
          <MarqueeBand />
          <MyStorySection />
          <FAQSection />
          <FinalCTASection />
          <Footer />
        </Suspense>
        <StickyApplyButton />
      </main>
    </QuizProvider>
  );
};

export default Coaching;
