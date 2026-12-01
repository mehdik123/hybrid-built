/** Observe an element entering/leaving the viewport (with margin). Returns a disconnect fn. */
export const observeInView = (
  el: Element,
  onChange: (inView: boolean) => void,
  rootMargin = "100px"
): (() => void) => {
  if (typeof IntersectionObserver === "undefined") {
    onChange(true);
    return () => {};
  }
  const io = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), {
    rootMargin,
    threshold: 0,
  });
  io.observe(el);
  return () => io.disconnect();
};

/** Only one <video> may play at a time. */
export const EXCLUSIVE_MEDIA_EVENT = "hb:exclusive-media";

export const claimExclusiveMedia = (owner: string) => {
  window.dispatchEvent(new CustomEvent(EXCLUSIVE_MEDIA_EVENT, { detail: owner }));
};
