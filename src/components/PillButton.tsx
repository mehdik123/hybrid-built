import { forwardRef, useEffect, useRef, type ReactNode, type AnchorHTMLAttributes, type ButtonHTMLAttributes } from "react";
import { ArrowRight } from "lucide-react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { useLanguage } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";

type PillVariant = "glass" | "ink" | "paper";

type SharedProps = {
  label: string;
  variant?: PillVariant;
  showArrow?: boolean;
  magnetic?: boolean;
  className?: string;
  children?: ReactNode;
};

type PillAsLink = SharedProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children"> & {
    href: string;
    as?: "a";
  };

type PillAsButton = SharedProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
    href?: undefined;
    as?: "button";
  };

export type PillButtonProps = PillAsLink | PillAsButton;

const useMagnetic = (enabled: boolean) => {
  const ref = useRef<HTMLElement | null>(null);
  const xTo = useRef<ReturnType<typeof gsap.quickTo> | null>(null);
  const yTo = useRef<ReturnType<typeof gsap.quickTo> | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || prefersReducedMotion()) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    xTo.current = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
    yTo.current = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      xTo.current?.(gsap.utils.clamp(-8, 8, dx * 0.2));
      yTo.current?.(gsap.utils.clamp(-8, 8, dy * 0.2));
    };
    const onLeave = () => {
      xTo.current?.(0);
      yTo.current?.(0);
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      gsap.set(el, { x: 0, y: 0 });
    };
  }, [enabled]);

  return ref;
};

const PillButton = forwardRef<HTMLAnchorElement | HTMLButtonElement, PillButtonProps>(
  function PillButton(props, forwardedRef) {
    const {
      label,
      variant = "glass",
      showArrow = true,
      magnetic = true,
      className,
      children,
      ...rest
    } = props;
    const { isRTL } = useLanguage();
    const magRef = useMagnetic(magnetic);

    const setRefs = (node: HTMLAnchorElement | HTMLButtonElement | null) => {
      magRef.current = node;
      if (typeof forwardedRef === "function") forwardedRef(node as never);
      else if (forwardedRef) (forwardedRef as { current: typeof node }).current = node;
    };

    const classes = cn("btn-pill", `btn-pill--${variant}`, className);

    const content = (
      <>
        <span className="btn-pill__label">
          <span>{label}</span>
          <span aria-hidden="true">{label}</span>
        </span>
        {children}
        {showArrow && (
          <span className="btn-pill__arrow" aria-hidden>
            <ArrowRight style={isRTL ? { transform: "scaleX(-1)" } : undefined} />
          </span>
        )}
      </>
    );

    if ("href" in props && props.href) {
      const { href, as: _as, label: _l, variant: _v, showArrow: _s, magnetic: _m, className: _c, children: _ch, ...anchorRest } =
        props as PillAsLink;
      return (
        <a ref={setRefs as never} href={href} className={classes} {...anchorRest}>
          {content}
        </a>
      );
    }

    const buttonRest = rest as ButtonHTMLAttributes<HTMLButtonElement>;
    return (
      <button ref={setRefs as never} type="button" className={classes} {...buttonRest}>
        {content}
      </button>
    );
  }
);

export default PillButton;
