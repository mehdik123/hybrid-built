export const COMING_SOON_EVENT = "hb:coming-soon";

/** Open the product coming-soon popup from anywhere on the landing page. */
export const openComingSoon = () => {
  window.dispatchEvent(new Event(COMING_SOON_EVENT));
};
