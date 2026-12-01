export type TestimonialMeta = {
  pairIndex: number;
  firstName: string;
  quote: string;
  weeks: number;
  gender: "male" | "female";
};

/**
 * Optional captions for results pairs.
 * When empty, cards show before/after photos only.
 * Fill entries to show name + quote under the matching pairIndex (1-16).
 */
export const testimonialsMeta: TestimonialMeta[] = [];

/** Strongest visible changes first. */
export const RESULTS_PAIR_ORDER = [
  16, 1, 7, 9, 12, 15, 2, 6, 4, 8, 14, 3, 5, 10, 13, 11,
] as const;
