import { useEffect } from "react";
import Header from "@/components/Header";
import HeroSection from "@/components/sections/HeroSection";
import ResultsSlider from "@/components/sections/ResultsSlider";
import ClientStoryVideo from "@/components/sections/ClientStoryVideo";
import StatementScene from "@/components/sections/StatementScene";
import CoachingRows from "@/components/sections/CoachingRows";
import AppPhonesSection from "@/components/sections/AppPhonesSection";
import EntryProductsSection from "@/components/sections/EntryProductsSection";
import StatsCards from "@/components/sections/StatsCards";
import MarqueeBand from "@/components/sections/MarqueeBand";
import MyStorySection from "@/components/sections/MyStorySection";
import FAQSection from "@/components/sections/FAQSection";
import FinalCTASection from "@/components/sections/FinalCTASection";
import Footer from "@/components/sections/Footer";
import LanguageSelectorModal from "@/components/LanguageSelectorModal";
import StickyApplyButton from "@/components/StickyApplyButton";
import { QuizProvider } from "@/contexts/QuizContext";
import { useLanguage } from "@/contexts/AppContext";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { refreshScrollAfterLoad } from "@/lib/refreshScroll";
import { preloadEverything } from "@/lib/preload";
import { bindRevealSafetyNet } from "@/motion/revealRegistry";

/** 1-on-1 online coaching sales funnel. Every section mounts in the first render. */
const Coaching = () => {
  const { scrollTo, lenis } = useSmoothScroll();
  const { language } = useLanguage();

  useEffect(() => {
    refreshScrollAfterLoad();
  }, []);

  useEffect(() => {
    return bindRevealSafetyNet(() => Boolean(lenis?.isScrolling));
  }, [lenis]);

  // After the hero paints: fonts + every image decoded in batches, then one ScrollTrigger refresh.
  useEffect(() => {
    preloadEverything(language);
  }, [language]);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const timer = window.setTimeout(() => {
      scrollTo(hash, { duration: 1.4 });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [scrollTo]);

  return (
    <QuizProvider>
      <main className="min-h-screen bg-ink relative">
        <LanguageSelectorModal />
        <Header variant="coaching" />
        <HeroSection />
        <ResultsSlider />
        <ClientStoryVideo />
        <StatementScene />
        <div className="cv-auto"><CoachingRows /></div>
        <div className="cv-auto"><AppPhonesSection /></div>
        <div className="cv-auto"><EntryProductsSection /></div>
        <div className="cv-auto"><StatsCards /></div>
        <div className="cv-auto"><MarqueeBand /></div>
        <div className="cv-auto"><MyStorySection /></div>
        <div className="cv-auto"><FAQSection /></div>
        <div className="cv-auto"><FinalCTASection /></div>
        <div className="cv-auto"><Footer /></div>
        <StickyApplyButton />
      </main>
    </QuizProvider>
  );
};

export default Coaching;
