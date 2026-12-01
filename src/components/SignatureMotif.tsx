import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { observeInView } from "@/motion/inView";
import { cn } from "@/lib/utils";

type SignatureMotifProps = {
  className?: string;
};

/**
 * Brand signature: thin crimson crosshair. Spins 360deg / 20s on the GSAP ticker,
 * paused while off screen.
 */
const SignatureMotif = ({ className }: SignatureMotifProps) => {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const spin = gsap.to(el, {
      rotation: 360,
      duration: 20,
      ease: "none",
      repeat: -1,
      paused: true,
      transformOrigin: "50% 50%",
    });
    const disconnect = observeInView(el, (inView) => {
      if (inView) {
        el.style.willChange = "transform";
        spin.play();
      } else {
        spin.pause();
        el.style.willChange = "";
      }
    });
    return () => {
      disconnect();
      spin.kill();
    };
  }, []);

  return (
    <svg ref={ref} className={cn("signature-motif", className)} viewBox="0 0 48 48" fill="none" aria-hidden>
      <circle cx="24" cy="24" r="22" stroke="currentColor" strokeWidth="1" />
      <path d="M24 6v36M6 24h36" stroke="currentColor" strokeWidth="1" />
      <circle cx="24" cy="24" r="3" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
};

export default SignatureMotif;
