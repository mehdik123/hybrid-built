import { ASSETS } from "@/lib/constants";
import { RESULTS_PAIR_ORDER } from "@/content/testimonials";
import { refreshScrollTriggers } from "@/lib/refreshScroll";

type Lang = "en" | "fr" | "ar";

const BATCH = 6;

/** Held so decoded bitmaps stay reachable for the page lifetime. */
const held: HTMLImageElement[] = [];
let imagesStarted = false;
let refreshed = false;
let imagesDone = false;

export const PRELOAD_DONE_EVENT = 'hb:images-preloaded';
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
    // decode() resolves once the bitmap is ready; a failure must never block the queue.
    img.decode().then(
      () => resolve(),
      () => resolve()
    );
  });

const yieldToMain = () => new Promise<void>((r) => window.setTimeout(r, 0));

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

/** One ScrollTrigger refresh, once, after fonts and the first batch have landed. */
const refreshOnce = () => {
  if (refreshed) return;
  refreshed = true;
  refreshScrollTriggers();
};

/**
 * After the hero has painted: fonts for the active language, then every image on the page in
 * batches of 6 (new Image + decode), so sections are decoded before they scroll into view.
 */
export const preloadEverything = (lang: Lang) => {
  const fontsDone = preloadFonts(lang);
  if (imagesStarted) return;
  imagesStarted = true;

  const run = async () => {
    const urls = imageUrls();
    for (let i = 0; i < urls.length; i += BATCH) {
      await Promise.all(urls.slice(i, i + BATCH).map(loadOne));
      if (i === 0) {
        await fontsDone;
        refreshOnce();
      }
      await yieldToMain();
    }
    imagesDone = true;
    window.dispatchEvent(new Event(PRELOAD_DONE_EVENT));
  };

  const start = () => void run();
  const afterPaint = () => {
    if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(start, { timeout: 300 });
    else window.setTimeout(start, 300);
  };
  // Two frames: the hero is on screen before any of this competes with it.
  requestAnimationFrame(() => requestAnimationFrame(afterPaint));
};
