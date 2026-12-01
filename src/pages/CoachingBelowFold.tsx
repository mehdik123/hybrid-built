import { useEffect, useRef, useState, type ComponentType } from "react";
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
import { observeInView } from "@/motion/inView";
import { refreshAfterSectionsMount } from "@/lib/refreshScroll";

const SECTIONS: ComponentType[] = [
  ResultsSlider,
  ClientStoryVideo,
  StatementScene,
  CoachingRows,
  AppPhonesSection,
  EntryProductsSection,
  StatsCards,
  MarqueeBand,
  MyStorySection,
  FAQSection,
  FinalCTASection,
  Footer,
];

/** Rough height per pending section so the placeholder keeps the page long enough to scroll. */
const PENDING_SECTION_H = 600;

const idle = (fn: () => void) =>
  "requestIdleCallback" in window
    ? window.requestIdleCallback(fn, { timeout: 400 })
    : window.setTimeout(fn, 60);

/**
 * Everything below the hero. Sections mount one per idle slot so no single task
 * lays out the whole page; jumping ahead (scroll or #hash) mounts the rest at once.
 */
const CoachingBelowFold = () => {
  const [count, setCount] = useState(() => (window.location.hash ? SECTIONS.length : 2));
  const placeholderRef = useRef<HTMLDivElement>(null);
  const done = count >= SECTIONS.length;

  useEffect(() => {
    if (done) return;
    const id = idle(() => setCount((c) => c + 1));
    return () => {
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(id as number);
      else window.clearTimeout(id as number);
    };
  }, [count, done]);

  useEffect(() => {
    const el = placeholderRef.current;
    if (done || !el) return;
    return observeInView(
      el,
      (near) => {
        if (near) setCount(SECTIONS.length);
      },
      "1500px 0px"
    );
  }, [done]);

  useEffect(() => {
    if (done) refreshAfterSectionsMount();
  }, [done]);

  return (
    <>
      {SECTIONS.slice(0, count).map((Section, i) => (
        <Section key={i} />
      ))}
      {!done ? (
        <div
          ref={placeholderRef}
          className="w-full bg-ink"
          style={{ minHeight: (SECTIONS.length - count) * PENDING_SECTION_H }}
          aria-hidden
        />
      ) : null}
    </>
  );
};

export default CoachingBelowFold;
