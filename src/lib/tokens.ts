/**
 * Design tokens mirrored from CSS variables.
 * Swap FONT_DISPLAY to "PP Formula Condensed" when licensed.
 */
export const FONT_DISPLAY = "Saira Condensed";
export const FONT_DISPLAY_AR = "Cairo";
export const FONT_BODY = "Inter";
export const FONT_BODY_AR = "Cairo";
export const FONT_LABEL = "Space Grotesk";

export const COLORS = {
  paper: "#E7E6E2",
  ink: "#0A0A0A",
  ink2: "#141414",
  crimson: "#E8112D",
  crimsonDarkUi: "#EF2B44",
  footerInk: "#0D0D0D",
  lineLight: "rgba(10,10,10,0.12)",
  lineDark: "rgba(231,230,226,0.14)",
} as const;

/** Section surface rhythm (top → bottom) for nav theme / grain. */
export const SECTION_SURFACES = [
  "light", // hero frame sits dark; statement starts paper
  "light",
  "light",
  "dark", // marquee
  "dark", // coaching
  "red", // community
  "dark", // results
  "dark", // video
  "red", // my story
  "light", // products
  "light", // faq
  "dark", // footer
] as const;

export type SurfaceTheme = "light" | "dark" | "red";
