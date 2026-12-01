import { useEffect } from "react";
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
import { refreshAfterSectionsMount } from "@/lib/refreshScroll";

/** Everything below the hero — one lazy chunk after first paint. */
const CoachingBelowFold = () => {
  useEffect(() => {
    refreshAfterSectionsMount();
  }, []);

  return (
    <>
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
    </>
  );
};

export default CoachingBelowFold;
