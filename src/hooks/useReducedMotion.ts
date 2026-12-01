import { useMotionMode } from "@/hooks/useMotionMode";

/** @deprecated Prefer useMotionMode().reduced — reads footer toggle, not OS. */
export const useReducedMotion = () => useMotionMode().reduced;
