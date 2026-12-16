import { forwardRef, useEffect, useRef, type ReactNode, type AnchorHTMLAttributes, type ButtonHTMLAttributes } from "react";
import { ArrowRight } from "lucide-react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { useLanguage } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";
import { isInstagramDmHref, openInstagramDm } from "@/lib/openInstagramDm";

/** One primary (crimson) and one secondary (outline) button for the whole site. */
type ButtonVariant = "primary" | "secondary";

type SharedProps = {
  label: string;
  variant?: ButtonVariant;
  /** Compact height (header, tight rows). Same font and shape. */
  small?: boolean;
  /** Full width of the container. */
  block?: boolean;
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

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || prefersReducedMotion()) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });

    const onMove = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      xTo(gsap.utils.clamp(-8, 8, (e.clientX - (r.left + r.width / 2)) * 0.2));
      yTo(gsap.utils.clamp(-8, 8, (e.clientY - (r.top + r.height / 2)) * 0.2));
    };
    const onLeave = () => {
      xTo(0);
      yTo(0);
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
      variant = "primary",
      small,
      block,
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

    const classes = cn(
      variant === "primary" ? "btn-primary" : "btn-secondary",
      small && "btn--sm",
      block && "btn--block",
      className
    );

    const content = (
      <>
        <span className="btn__label">
          <span>{label}</span>
          <span aria-hidden="true">{label}</span>
        </span>
        {children}
        {showArrow && (
          <span className="btn__arrow" aria-hidden>
            <ArrowRight style={isRTL ? { transform: "scaleX(-1)" } : undefined} />
          </span>
        )}
      </>
    );

    if ("href" in props && props.href) {
      const {
        href,
        as: _as,
        label: _l,
        variant: _v,
        small: _sm,
        block: _b,
        showArrow: _s,
        magnetic: _m,
        className: _c,
        children: _ch,
        onClick,
        target,
        rel,
        ...anchorRest
      } = props as PillAsLink;
      const igDm = isInstagramDmHref(href);
      return (
        <a
          ref={setRefs as never}
          href={href}
          className={classes}
          // ig.me must not open in a new web tab — that forces Instagram Web / Google login.
          target={igDm ? undefined : target}
          rel={igDm ? undefined : rel}
          onClick={(e) => {
            if (igDm) openInstagramDm(href, e.nativeEvent);
            onClick?.(e);
          }}
          {...anchorRest}
        >
          {content}
        </a>
      );
    }

    const {
      as: _as,
      label: _l,
      variant: _v,
      small: _sm,
      block: _b,
      showArrow: _s,
      magnetic: _m,
      className: _c,
      children: _ch,
      ...buttonRest
    } = rest as ButtonHTMLAttributes<HTMLButtonElement> & Record<string, unknown>;
    return (
      <button ref={setRefs as never} type="button" className={classes} {...buttonRest}>
        {content}
      </button>
    );
  }
);

export default PillButton;
