type RevealHandle = {
  el: HTMLElement;
  complete: () => void;
  played: () => boolean;
};

const handles = new Set<RevealHandle>();

export const registerReveal = (handle: RevealHandle) => {
  handles.add(handle);
  return () => {
    handles.delete(handle);
  };
};

/** Complete any reveal whose top is at or above the viewport bottom and hasn't played. */
export const completePassedReveals = () => {
  const bottom = window.innerHeight;
  handles.forEach((h) => {
    if (h.played()) return;
    const top = h.el.getBoundingClientRect().top;
    if (top < bottom) h.complete();
  });
};

let stopTimer: number | null = null;

/** Debounced 200ms after Lenis scroll stops (or native scroll idle). */
export const bindRevealSafetyNet = (getIsScrolling?: () => boolean) => {
  const schedule = () => {
    if (stopTimer) window.clearTimeout(stopTimer);
    stopTimer = window.setTimeout(() => {
      if (getIsScrolling?.()) {
        schedule();
        return;
      }
      completePassedReveals();
      // Stop listening once every reveal has played.
      if ([...handles].every((h) => h.played())) {
        window.removeEventListener("scroll", onScroll);
        if (stopTimer) window.clearTimeout(stopTimer);
        stopTimer = null;
      }
    }, 200);
  };

  const onScroll = () => schedule();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("load", () => completePassedReveals());
  window.setTimeout(() => completePassedReveals(), 400);

  return () => {
    window.removeEventListener("scroll", onScroll);
    if (stopTimer) window.clearTimeout(stopTimer);
  };
};
