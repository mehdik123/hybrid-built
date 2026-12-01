import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { cn } from "@/lib/utils";

type SignatureMotifProps = {
  className?: string;
  /** Extra rotation nudge from scroll velocity. Default on. */
  velocityNudge?: boolean;
};

/**
 * Brand signature: thin crimson crosshair (not The Grind's interlocking circles).
 * Spins 360deg / 20s; optionally nudged by Lenis scroll velocity.
 */
const SignatureMotif = ({ className, velocityNudge = true }: SignatureMotifProps) => {
  const ref = useRef<SVGSVGElement>(null);
  const { getVelocity, enabled } = useSmoothScroll();

  useEffect(() => {
    if (!velocityNudge || prefersReducedMotion()) return;
    const el = ref.current;
    if (!el) return;

    let raf = 0;
    const tick = () => {
      if (enabled) {
        const v = gsap.utils.clamp(-12, 12, getVelocity() / 80);
        gsap.set(el, { rotate: `+=${v * 0.08}` });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [velocityNudge, enabled, getVelocity]);

  return (
    <svg
      ref={ref}
      className={cn("signature-motif", className)}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden
    >
      <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="1" />
      <path d="M24 6v36M6 24h36" stroke="currentColor" strokeWidth="1" />
      <circle cx="24" cy="24" r="3" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
};

export default SignatureMotif;
