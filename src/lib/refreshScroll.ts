import { ScrollTrigger, registerGsap } from "@/lib/gsap";

type LenisLike = {
  isScrolling?: boolean | string;
  resize?: () => void;
};

let lenisRef: LenisLike | null = null;
let resizeTimer: number | null = null;
let waitTimer: number | null = null;
let refreshBound = false;

export const setRefreshLenis = (lenis: LenisLike | null) => {
  lenisRef = lenis;
};

/** Wait until Lenis isn't scrolling for 150ms, then refresh + resize. */
export const refreshScrollTriggers = () => {
  registerGsap();
  const run = () => {
    ScrollTrigger.refresh();
    lenisRef?.resize?.();
  };

  if (waitTimer) window.clearTimeout(waitTimer);

  const tryRun = () => {
    const scrolling = Boolean(lenisRef?.isScrolling);
    if (scrolling) {
      waitTimer = window.setTimeout(tryRun, 150);
      return;
    }
    waitTimer = window.setTimeout(() => {
      if (lenisRef?.isScrolling) {
        tryRun();
        return;
      }
      run();
    }, 150);
  };

  tryRun();
};

const bindRefreshListener = () => {
  if (refreshBound) return;
  refreshBound = true;
  ScrollTrigger.addEventListener("refresh", () => {
    lenisRef?.resize?.();
  });
};

/**
 * Refresh only at: fonts ready, sections mounted signal, debounced resize.
 */
export const refreshScrollAfterLoad = () => {
  bindRefreshListener();

  void (document.fonts?.ready ?? Promise.resolve()).then(() => {
    refreshScrollTriggers();
  });

  const onResize = () => {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => refreshScrollTriggers(), 150);
  };
  window.addEventListener("resize", onResize);
};

/** Call once when below-fold sections have mounted. */
export const refreshAfterSectionsMount = () => {
  bindRefreshListener();
  refreshScrollTriggers();
};
