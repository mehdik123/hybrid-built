/**
 * Mobile browsers (especially iOS Safari) block unmuted media until a real
 * user gesture. Scrolling alone does not count. We mark the page as unlocked
 * on the first pointer/key gesture so the testimonial can play with sound.
 */

let unlocked = false;
const waiters = new Set<() => void>();

const markUnlocked = () => {
  if (unlocked) return;
  unlocked = true;
  waiters.forEach((fn) => fn());
  waiters.clear();
};

let bound = false;

/** Call once from the app shell. Safe to call repeatedly. */
export const bindAudioUnlock = () => {
  if (bound || typeof window === "undefined") return;
  bound = true;
  if (unlocked) return;
  const opts: AddEventListenerOptions = { capture: true, passive: true };
  const onGesture = () => {
    markUnlocked();
    gestures.forEach((e) => document.removeEventListener(e, onGesture, opts));
  };
  const gestures = ["pointerdown", "touchend", "click", "keydown"] as const;
  gestures.forEach((e) => document.addEventListener(e, onGesture, opts));
};

export const isAudioUnlocked = () => unlocked;

/** Run immediately if already unlocked, otherwise on the next user gesture. */
export const onAudioUnlocked = (fn: () => void) => {
  if (unlocked) {
    fn();
    return () => undefined;
  }
  waiters.add(fn);
  return () => {
    waiters.delete(fn);
  };
};
