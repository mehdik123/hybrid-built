export type MotionMode = "full" | "reduced";

const STORAGE_KEY = "unbreakables-motion";
export const MOTION_CHANGE_EVENT = "motion-mode-change";

/** Read toggle only — never the OS prefers-reduced-motion media query. Default: full. */
export const getMotionMode = (): MotionMode => {
  if (typeof window === "undefined") return "full";
  const fromDom = document.documentElement.dataset.motion;
  if (fromDom === "reduced" || fromDom === "full") return fromDom;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "reduced" || saved === "full") return saved;
  } catch {
    /* private mode */
  }
  return "full";
};

export const applyMotionMode = (mode: MotionMode) => {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.motion = mode;
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new CustomEvent(MOTION_CHANGE_EVENT, { detail: mode }));
};

export const toggleMotionMode = (): MotionMode => {
  const next: MotionMode = getMotionMode() === "reduced" ? "full" : "reduced";
  applyMotionMode(next);
  return next;
};

/** Boot: sync dataset from storage (default full). */
export const initMotionMode = () => {
  applyMotionMode(getMotionMode());
};

export const isMotionReduced = () => getMotionMode() === "reduced";
