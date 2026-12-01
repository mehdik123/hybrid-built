import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/sections/HeroSection";
import Preloader from "@/components/Preloader";
import LanguageSelectorModal from "@/components/LanguageSelectorModal";
import StickyApplyButton from "@/components/StickyApplyButton";
import { QuizProvider } from "@/contexts/QuizContext";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { refreshScrollAfterLoad, refreshScrollTriggers } from "@/lib/refreshScroll";

const loadResults = () => import("@/components/sections/ResultsSlider");
const loadVideo = () => import("@/components/sections/ClientStoryVideo");
const loadStatement = () => import("@/components/sections/StatementScene");
const loadCoaching = () => import("@/components/sections/CoachingRows");
const loadApp = () => import("@/components/sections/AppPhonesSection");
const loadProducts = () => import("@/components/sections/EntryProductsSection");
const loadStats = () => import("@/components/sections/StatsCards");
const loadMarquee = () => import("@/components/sections/MarqueeBand");
const loadStory = () => import("@/components/sections/MyStorySection");
const loadFaq = () => import("@/components/sections/FAQSection");
const loadCta = () => import("@/components/sections/FinalCTASection");
const loadFooter = () => import("@/components/sections/Footer");

const ResultsSlider = lazy(loadResults);
const ClientStoryVideo = lazy(loadVideo);
const StatementScene = lazy(loadStatement);
const CoachingRows = lazy(loadCoaching);
const AppPhonesSection = lazy(loadApp);
const EntryProductsSection = lazy(loadProducts);
const StatsCards = lazy(loadStats);
const MarqueeBand = lazy(loadMarquee);
const MyStorySection = lazy(loadStory);
const FAQSection = lazy(loadFaq);
const FinalCTASection = lazy(loadCta);
const Footer = lazy(loadFooter);

const SectionShell = ({ minHeight }: { minHeight: number }) => (
  <div
    className="w-full bg-ink"
    style={{ minHeight }}
    aria-hidden
  />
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

  // Prefetch every section chunk right after the hero has painted
  useEffect(() => {
    if (!introReady) return;
    const prefetch = () => {
      void Promise.all([
        loadResults(),
        loadVideo(),
        loadStatement(),
        loadCoaching(),
        loadApp(),
        loadProducts(),
        loadStats(),
        loadMarquee(),
        loadStory(),
        loadFaq(),
        loadCta(),
        loadFooter(),
      ]).then(() => refreshScrollTriggers());
    };
    let idleId: number | null = null;
    if ("requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(prefetch, { timeout: 2000 });
    }
    const t = window.setTimeout(prefetch, 900);
    return () => {
      if (idleId != null && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      window.clearTimeout(t);
    };
  }, [introReady]);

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
        <Suspense fallback={<SectionShell minHeight={720} />}>
          <ResultsSlider />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={640} />}>
          <ClientStoryVideo />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={900} />}>
          <StatementScene />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={700} />}>
          <CoachingRows />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={820} />}>
          <AppPhonesSection />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={900} />}>
          <EntryProductsSection />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={280} />}>
          <StatsCards />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={120} />}>
          <MarqueeBand />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={700} />}>
          <MyStorySection />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={480} />}>
          <FAQSection />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={520} />}>
          <FinalCTASection />
        </Suspense>
        <Suspense fallback={<SectionShell minHeight={360} />}>
          <Footer />
        </Suspense>
        <StickyApplyButton />
      </main>
    </QuizProvider>
  );
};

export default Coaching;
