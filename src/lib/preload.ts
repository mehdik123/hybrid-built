import { ASSETS } from "@/lib/constants";
import { RESULTS_PAIR_ORDER } from "@/content/testimonials";
import { refreshScrollTriggers } from "@/lib/refreshScroll";

type Lang = "en" | "fr" | "ar";

const BATCH = 3;

/** Held so decoded bitmaps stay reachable for the page lifetime. */
const held: HTMLImageElement[] = [];
let imagesStarted = false;
let refreshed = false;
let imagesDone = false;

export const PRELOAD_DONE_EVENT = "hb:images-preloaded";
export const imagesPreloaded = () => imagesDone;

const imageUrls = (): string[] => {
  const pairs = RESULTS_PAIR_ORDER.flatMap((n) => [
    `/transformation-${n}-before.webp`,
    `/transformation-${n}-after.webp`,
  ]);
  const tiles = RESULTS_PAIR_ORDER.map((n) => `/transformation-${n}-after-gray.webp`);
  return [
    ...pairs, // 30 transformation WebPs
    ...tiles, // statement-scene deck
    ASSETS.statementPortrait,
    ASSETS.appHome,
    ASSETS.appTrain,
    ASSETS.appWarmup,
    ASSETS.appCardio,
    ASSETS.appNutrition,
    ASSETS.appWeight,
    ASSETS.appPhotos,
    "/hybrid-training-cover.jpg",
    "/split-finder-cover.jpg",
    ASSETS.storyPortrait,
    ASSETS.finalCtaPortrait,
    ASSETS.testimonialCover,
    "/testimonial-backdrop.webp",
  ];
};

const loadOne = (url: string) =>
  new Promise<void>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    held.push(img);
    img.decode().then(
      () => resolve(),
      () => resolve()
    );
  });

const yieldToMain = (ms = 40) => new Promise<void>((r) => window.setTimeout(r, ms));

export const preloadFonts = (lang: Lang) => {
  const fonts = document.fonts;
  if (!fonts?.load) return Promise.resolve();
  const specs =
    lang === "ar"
      ? ["700 1em Cairo", "400 1em Cairo", "900 1em 'Saira Condensed'", "500 1em 'Space Grotesk'"]
      : [
          "900 1em 'Saira Condensed'",
          "700 1em 'Saira Condensed'",
          "400 1em Inter",
          "500 1em 'Space Grotesk'",
        ];
  return Promise.all(specs.map((s) => fonts.load(s).catch(() => []))).then(() => undefined);
};

/** One ScrollTrigger refresh, once, after fonts have landed. */
const refreshOnce = () => {
  if (refreshed) return;
  refreshed = true;
  refreshScrollTriggers();
};

/**
 * Fonts load immediately for the active language.
 * Below-the-fold image preloading starts on first user scroll/pointer interaction or after idle,
 * in small batches of 3 with main-thread yields so initial load and LCP stay uncontested.
 */
export const preloadEverything = (lang: Lang) => {
  const fontsDone = preloadFonts(lang);
  void fontsDone.then(() => refreshOnce());

  if (imagesStarted) return;
  imagesStarted = true;

  let kicked = false;
  let scrolling = false;
  let scrollIdleTimer: number | null = null;
  const markScrolling = () => {
    scrolling = true;
    document.body.dataset.scrolling = "1";
    if (scrollIdleTimer != null) window.clearTimeout(scrollIdleTimer);
    scrollIdleTimer = window.setTimeout(() => {
      scrolling = false;
      delete document.body.dataset.scrolling;
    }, 150);
  };
  window.addEventListener("scroll", markScrolling, { passive: true });

  const run = async () => {
    if (kicked) return;
    kicked = true;
    window.removeEventListener("scroll", onInteract);
    window.removeEventListener("pointerdown", onInteract);
    const urls = imageUrls();
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const batch = mobile ? 2 : BATCH;
    for (let i = 0; i < urls.length; i += batch) {
      // Yield longer while the visitor is actively scrolling so decode does not fight Lenis/pins.
      let waits = 0;
      while (
        waits < 8 &&
        (scrolling || document.documentElement.classList.contains("lenis-scrolling"))
      ) {
        waits += 1;
        await yieldToMain(120);
      }
      await Promise.all(urls.slice(i, i + batch).map(loadOne));
      await yieldToMain(mobile ? 80 : 40);
    }
    imagesDone = true;
    window.removeEventListener("scroll", markScrolling);
    if (scrollIdleTimer != null) window.clearTimeout(scrollIdleTimer);
    delete document.body.dataset.scrolling;
    window.dispatchEvent(new Event(PRELOAD_DONE_EVENT));
  };

  const onInteract = () => {
    void run();
  };
  window.addEventListener("scroll", onInteract, { passive: true, once: true });
  window.addEventListener("pointerdown", onInteract, { passive: true, once: true });

  // Fallback for visitors who don't scroll right away: start after load settles.
  window.setTimeout(() => {
    if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(() => void run(), { timeout: 2000 });
    } else {
      void run();
    }
  }, 3500);
};
