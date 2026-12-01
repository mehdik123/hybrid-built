import { ScrollTrigger, registerGsap } from "@/lib/gsap";

/** Call after fonts / hero media settle so pins and reveals measure correctly. */
export const refreshScrollTriggers = () => {
  registerGsap();
  ScrollTrigger.refresh();
};

let resizeTimer: number | null = null;

/** One refresh after fonts + hero video; resize gets a single 150ms debounce. */
export const refreshScrollAfterLoad = () => {
  let done = false;
  const runOnce = () => {
    if (done) return;
    done = true;
    refreshScrollTriggers();
  };

  const waitFonts = document.fonts?.ready ?? Promise.resolve();
  const heroVideo = document.querySelector<HTMLVideoElement>("video[data-hero-video], .hero-video, #hero video");
  const waitVideo = heroVideo
    ? new Promise<void>((resolve) => {
        if (heroVideo.readyState >= 2) {
          resolve();
          return;
        }
        const onReady = () => {
          heroVideo.removeEventListener("loadeddata", onReady);
          resolve();
        };
        heroVideo.addEventListener("loadeddata", onReady, { once: true });
        window.setTimeout(resolve, 2000);
      })
    : Promise.resolve();

  void Promise.all([waitFonts, waitVideo]).then(runOnce);

  const onResize = () => {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => refreshScrollTriggers(), 150);
  };
  window.addEventListener("resize", onResize);
};
