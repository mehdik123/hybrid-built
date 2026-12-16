import { IG_DM_URL, IG_PROFILE_URL } from "@/lib/constants";

const isAndroid = () => /Android/i.test(navigator.userAgent || "");
const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent || "");

/**
 * Open an Instagram DM thread in the Instagram app when possible.
 *
 * Why not a plain <a target="_blank" href="ig.me/...">?
 * - ig.me is not supported on Instagram Web; a new tab often lands on the web
 *   login (Google / accounts) instead of the DM.
 * - Android App Links for ig.me are unreliable in Chrome, so we force the
 *   Instagram package via an intent:// URL.
 * - iOS Universal Links work best with a same-tab navigation, not _blank.
 */
export const openInstagramDm = (href: string = IG_DM_URL, event?: Event) => {
  event?.preventDefault();
  event?.stopPropagation?.();

  const url = href.startsWith("http") ? href : IG_DM_URL;

  if (isAndroid()) {
    try {
      const parsed = new URL(url);
      const fallback = encodeURIComponent(url);
      const intent =
        `intent://${parsed.host}${parsed.pathname}${parsed.search}` +
        `#Intent;scheme=https;package=com.instagram.android;` +
        `S.browser_fallback_url=${fallback};end`;
      window.location.assign(intent);
      return;
    } catch {
      /* fall through */
    }
  }

  if (isIOS()) {
    // Same-tab so iOS can hand off to the Instagram app via Universal Links.
    window.location.assign(url);
    return;
  }

  // Desktop: ig.me does not open a web DM. Send them to the profile instead.
  window.open(IG_PROFILE_URL, "_blank", "noopener,noreferrer");
};

/** True when this href should use openInstagramDm instead of a normal navigation. */
export const isInstagramDmHref = (href: string | undefined | null) =>
  Boolean(href && (/ig\.me\/m\//i.test(href) || /instagram\.com\/m\//i.test(href)));
