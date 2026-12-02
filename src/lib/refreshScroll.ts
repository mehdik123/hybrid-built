import { ScrollTrigger, registerGsap } from "@/lib/gsap";

type LenisLike = {
  isScrolling?: boolean | string;
  resize?: () => void;
};

let lenisRef: LenisLike | null = null;
let resizeTimer: number | null = null;
let waitTimer: number | null = null;
let refreshBound = false;
let resizeBound = false;
let lastWidth = 0;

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
 * No refreshes while the user scrolls. The only automatic refresh is the one in
 * lib/preload.ts (after fonts + the first image batch); this adds a debounced refresh when the
 * viewport WIDTH changes (rotation / window resize). Mobile address-bar height changes are ignored.
 */
export const refreshScrollAfterLoad = () => {
  bindRefreshListener();
  if (resizeBound) return;
  resizeBound = true;
  lastWidth = window.innerWidth;

  window.addEventListener("resize", () => {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => refreshScrollTriggers(), 200);
  });
};
