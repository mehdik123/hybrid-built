/** Instagram — personal brand (@mehdikamal___) */
export const IG_HANDLE = "mehdikamal___";
export const IG_PROFILE_URL = `https://instagram.com/${IG_HANDLE}`;
/**
 * Official ig.me DM deep link (opens the thread in the Instagram app on phones).
 * Use ?ref= for tracking only — Instagram does not support a prefilled ?text= message,
 * and that unofficial param often breaks the app handoff into a web Google login.
 */
export const IG_DM_URL = `https://ig.me/m/${IG_HANDLE}?ref=apply`;
/** Instagram DM for the HYBRID digital program, not online coaching */
export const IG_HYBRID_DM_URL = `https://ig.me/m/${IG_HANDLE}?ref=hybrid`;

/** Gumroad product page for the Hybrid Athlete Blueprint */
export const GUMROAD_HYBRID_URL = "https://mehdikamal7.gumroad.com/l/ukamgr";
/** Opens Gumroad checkout overlay immediately (skips long product browse) */
export const GUMROAD_HYBRID_CHECKOUT_URL = `${GUMROAD_HYBRID_URL}?wanted=true`;

/** Free Hybrid Split Finder tool (no email gate) */
export const SPLIT_FINDER_URL = "https://gainz-frequency-finder.lovable.app";

/** Bank transfer: contact first — RIB is sent privately, never shown on site */
export const IG_HYBRID_TRANSFER_DM_URL = `https://ig.me/m/${IG_HANDLE}?ref=hybrid_transfer`;

export const CTA_PRIMARY_EN = "Apply for coaching";
export const CTA_FRICTION_EN = "I review every application myself.";

export const BRAND_NAME = "EL MEHDI KAMAL";
export const SITE_URL = "https://mehdikamal.com";

/**
 * Editorial photography — one distinct Mehdi image per coaching surface.
 * Do not reuse the same path on multiple primary coaching sections.
 */
export const ASSETS = {
  logo: "/logo.png",
  pathCoaching: "/about-me-1280w.webp",
  pathBlueprint: "/hero-placeholder-1280w.webp",
  pathFreeTool: "/testimonial-cover.jpg",
  heroCoaching: "/hero-placeholder-1280w.webp",
  heroVideo: "/hero-bg.mp4",
  /** Hero video poster only (also in src/assets for bundling). */
  heroPoster: "/hero-poster-1280w.webp",
  /** Pinned statement centre card (pre-baked grayscale WebP) */
  statementPortrait: "/hero-placeholder-gray.webp",
  /** Offer / how-it-works portrait */
  offerPortrait: "/about-me-1280w.webp",
  /** Who I am story card */
  storyPortrait: "/about-me-1280w.webp",
  /** Final CTA background */
  finalCtaPortrait: "/hero-fallback-1280w.webp",
  identityPortrait: "/about-me-1280w.webp",
  productsHero: "/testimonial-cover.jpg",
  freeToolHero: "/hero-fallback-1280w.webp",
  gymPortrait: "/hero-placeholder-1280w.webp",
  doorwayPortrait: "/hero-placeholder-v2-1280w.webp",
  hybridCover: "/hybrid-training-cover.jpg",
  hybridCoverEn: "/hybrid-cover-en.jpg",
  hybridCoverDarija: "/hybrid-cover-darija.jpg",
  /** Client pair 11 (confirmed client). */
  clientTransform11Before: "/transformation-11-before.webp",
  clientTransform11After: "/transformation-11-after.webp",
  /** Frame from testimonial-video at ~2s (client). Not Mehdi cover. */
  testimonialCover: "/testimonial-frame-2s.webp",
  testimonialCoverJpg: "/testimonial-frame-2s.jpg",
  testimonialVideo: "/testimonial-video.mp4",
  testimonialVideoWebm: "/testimonial-video.webm",
  appHome: "/app-home-640.webp",
  appTrain: "/app-train-640.webp",
  appWarmup: "/app-warmup-v1-640.webp",
  appCardio: "/app-cardio-640.webp",
  appNutrition: "/app-nutrition-v2-640.webp",
  appWeight: "/app-weight-640.webp",
  appPhotos: "/app-photos-v4-640.webp",
  hybridAppHome: "/hybrid-app-home.png",
  hybridAppWeek: "/hybrid-app-week.png",
  hybridAppSession: "/hybrid-app-session.png",
  heroFallback: "/hero-fallback-1280w.webp",
  heroPlaceholderAlt: "/hero-placeholder-v2-1280w.webp",
  /** @deprecated aliases kept for non-coaching pages */
  aboutPortrait: "/hero-placeholder-v2-1280w.webp",
} as const;

/** App screens for the pinned statement grid (10 tiles around centre). */
export const STATEMENT_APP_SCREENS = [
  ASSETS.appHome,
  ASSETS.appTrain,
  ASSETS.appWarmup,
  ASSETS.appCardio,
  ASSETS.appNutrition,
  ASSETS.appWeight,
  ASSETS.appPhotos,
  ASSETS.hybridAppHome,
  ASSETS.hybridAppWeek,
  ASSETS.hybridAppSession,
] as const;

/** Instagram reel used for the in-page video testimonial */
export const TESTIMONIAL_REEL_URL =
  "https://www.instagram.com/reel/DVTqyzCjHoN/?utm_source=ig_web_copy_link";
export const TESTIMONIAL_REEL_EMBED =
  "https://www.instagram.com/reel/DVTqyzCjHoN/embed";

/** Index of MEHDI in transformations.testimonials */
export const FEATURED_TRANSFORM_INDEX = 10;
