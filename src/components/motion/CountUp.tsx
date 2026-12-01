import { useEffect, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { observeInView } from "@/motion/inView";

interface CountUpProps {
  end: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  className?: string;
  replay?: number;
}

const CountUp = ({ end, suffix = "", prefix = "", duration = 1400, className = "", replay = 0 }: CountUpProps) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = (n: number) => {
      el.textContent = `${prefix}${Math.round(n)}${suffix}`;
    };
    if (prefersReducedMotion()) {
      write(end);
      return;
    }

    const state = { n: 0 };
    let tween: gsap.core.Tween | null = null;
    const run = () => {
      state.n = 0;
      write(0);
      tween = gsap.to(state, {
        n: end,
        duration: duration / 1000,
        ease: "power3.out",
        onUpdate: () => write(state.n),
      });
    };

    if (replay > 0) {
      run();
      return () => {
        tween?.kill();
      };
    }

    let ran = false;
    const disconnect = observeInView(
      el,
      (inView) => {
        if (inView && !ran) {
          ran = true;
          run();
        }
      },
      "0px"
    );
    return () => {
      disconnect();
      tween?.kill();
    };
  }, [end, duration, prefix, suffix, replay]);

  return <span ref={ref} className={className} />;
};

export default CountUp;
