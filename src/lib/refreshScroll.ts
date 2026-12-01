import { ScrollTrigger, registerGsap } from "@/lib/gsap";

/** Call after fonts / hero media settle so pins and reveals measure correctly. */
export const refreshScrollTriggers = () => {
  registerGsap();
  ScrollTrigger.refresh();
};

export const refreshScrollAfterLoad = () => {
  const run = () => refreshScrollTriggers();

  if (document.fonts?.ready) {
    void document.fonts.ready.then(run);
  } else {
    window.addEventListener("load", run, { once: true });
  }

  // Extra pass after late images / lazy sections
  window.setTimeout(run, 600);
  window.setTimeout(run, 1800);
};
