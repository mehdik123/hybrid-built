import { useEffect, useRef, useState } from "react";
import { translations } from "@/lib/translations";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { isolateLatin } from "@/lib/bidi";
import { useLanguage } from "@/contexts/AppContext";
import { ASSETS, BRAND_NAME, IG_DM_URL, IG_PROFILE_URL } from "@/lib/constants";
import LanguageToggle from "@/components/LanguageToggle";
import PillButton from "@/components/PillButton";
import { useSmoothScroll } from "@/providers/SmoothScrollProvider";
import { useNavChrome } from "@/hooks/useNavChrome";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";
import type { SurfaceTheme } from "@/lib/tokens";

type HeaderVariant = "brand" | "coaching" | "product";

interface HeaderProps {
  variant?: HeaderVariant;
}

type NavLink =
  | { label: string; href: string }
  | { label: string; to: string };

const Header = ({ variant }: HeaderProps) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { language, isRTL } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const { scrollTo } = useSmoothScroll();
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuLinksRef = useRef<HTMLElement>(null);
  const { theme } = useNavChrome(headerRef);

  const resolvedVariant: HeaderVariant =
    variant ??
    (location.pathname === "/hybrid-athlete-blueprint" || location.pathname === "/hybrid-build"
      ? "product"
      : location.pathname === "/" || location.pathname === "/coaching"
        ? "coaching"
        : "brand");

  const isCoachingPage = resolvedVariant === "coaching";

  const coachingLinks: NavLink[] = [
    {
      label: language === "en" ? "Results" : language === "fr" ? "Résultats" : "النتائج",
      href: "#proof",
    },
    {
      label: language === "en" ? "Coaching" : language === "fr" ? "Coaching" : isolateLatin("الـ coaching"),
      href: "#offer",
    },
    {
      label: language === "en" ? "Products" : language === "fr" ? "Produits" : "المنتجات",
      href: "#products",
    },
    {
      label: language === "en" ? "FAQ" : language === "fr" ? "FAQ" : "الأسئلة",
      href: "#faq",
    },
  ];

  const productLinks: NavLink[] = [
    { label: language === "en" ? "Home" : language === "fr" ? "Accueil" : "الرئيسية", to: "/" },
    {
      label: language === "en" ? "Checkout" : language === "fr" ? "Paiement" : "الخلاص",
      href: "#checkout",
    },
  ];

  const navLinks = resolvedVariant === "product" ? productLinks : coachingLinks;

  const applyLabel =
    language === "en" ? "Apply" : language === "fr" ? "Postuler" : "بدا معايا";
  const menuLabel = language === "ar" ? "القائمة" : "Menu";
  const closeLabel = language === "ar" ? "إغلاق" : language === "fr" ? "Fermer" : "Close";

  const onPaper = theme === "light" && !isMenuOpen;
  const tone: SurfaceTheme = onPaper ? "light" : theme;

  useEffect(() => {
    document.body.style.overflow = isMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMenuOpen]);

  useEffect(() => {
    if (!isMenuOpen || !menuRef.current) return;
    registerGsap();
    const menu = menuRef.current;
    const reduced = prefersReducedMotion();

    if (reduced) {
      gsap.set(menu, { opacity: 1, clipPath: "none" });
      return;
    }

    const origin = isRTL ? "top left" : "top right";
    gsap.fromTo(
      menu,
      { clipPath: `circle(0% at ${origin})` },
      {
        clipPath: `circle(150% at ${origin})`,
        duration: 0.9,
        ease: "expo.inOut",
      }
    );

    const links = menu.querySelectorAll<HTMLElement>("[data-menu-link]");
    gsap.fromTo(
      links,
      { yPercent: 110, opacity: 0 },
      {
        yPercent: 0,
        opacity: 1,
        duration: 1.1,
        ease: "power4.out",
        stagger: 0.08,
        delay: 0.25,
      }
    );
  }, [isMenuOpen, isRTL]);

  const handleHashClick = (href: string) => {
    const onCoachingHome =
      location.pathname === "/" || location.pathname === "/coaching";
    const onProduct =
      location.pathname === "/hybrid-athlete-blueprint" || location.pathname === "/hybrid-build";

    if ((isCoachingPage && onCoachingHome) || (resolvedVariant === "product" && onProduct)) {
      scrollTo(href, { duration: 1.4 });
    } else if (isCoachingPage) {
      navigate("/" + href);
    } else if (resolvedVariant === "product") {
      navigate("/hybrid-athlete-blueprint" + href);
    } else {
      navigate("/" + href);
    }
    setIsMenuOpen(false);
  };

  const closeMenu = () => {
    if (!menuRef.current || prefersReducedMotion()) {
      setIsMenuOpen(false);
      return;
    }
    const origin = isRTL ? "top left" : "top right";
    gsap.to(menuRef.current, {
      clipPath: `circle(0% at ${origin})`,
      duration: 0.55,
      ease: "expo.inOut",
      onComplete: () => setIsMenuOpen(false),
    });
  };

  return (
    <>
      <header
        ref={headerRef}
        className="site-header fixed z-[90] pointer-events-none"
        data-nav-tone={tone}
        style={{
          top: "var(--inset-frame)",
          left: "var(--inset-frame)",
          right: "var(--inset-frame)",
        }}
      >
        <div
          className={cn(
            "pointer-events-auto rounded-media transition-[background,color] duration-300",
            onPaper
              ? "bg-paper/[0.97] text-ink"
              : "bg-transparent text-paper"
          )}
        >
          {/* Hero top gradient when over dark video */}
          {!onPaper && (
            <div
              className="pointer-events-none absolute inset-x-0 -top-[var(--inset-frame)] h-28 -z-10"
              style={{
                background: "linear-gradient(to bottom, rgba(10,10,10,0.55), transparent)",
              }}
              aria-hidden
            />
          )}

          <div
            className={cn(
              "flex items-center justify-between gap-3 px-3 py-3 md:px-5 md:py-3.5",
              isRTL && "flex-row-reverse"
            )}
          >
            <Link
              to="/"
              className={cn(
                "relative z-[91] flex items-center gap-2.5 shrink-0 group",
                isRTL && "flex-row-reverse"
              )}
            >
              <img src={ASSETS.logo} alt={BRAND_NAME} className="h-8 w-auto md:h-9" />
              <span
                className={cn(
                  "hidden lg:block font-display text-[11px] tracking-[0.14em]",
                  onPaper ? "text-ink/80 group-hover:text-ink" : "text-paper/90 group-hover:text-paper"
                )}
              >
                {BRAND_NAME}
              </span>
            </Link>

            {/* Centre anchors — desktop */}
            <nav
              className={cn(
                "hidden md:flex items-center gap-6 lg:gap-8 absolute left-1/2 -translate-x-1/2",
                isRTL && "flex-row-reverse"
              )}
              aria-label={translations.ui.primaryNav[language]}
            >
              {navLinks.map((link, i) => {
                const label = link.label;
                if ("to" in link) {
                  return (
                    <Link
                      key={link.to + i}
                      to={link.to}
                      className={cn(
                        "font-label text-[14px] font-medium tracking-[0.08em] uppercase transition-opacity hover:opacity-80",
                        onPaper ? "text-ink" : "text-paper"
                      )}
                    >
                      {label}
                    </Link>
                  );
                }
                return (
                  <button
                    key={link.href + i}
                    type="button"
                    onClick={() => handleHashClick(link.href)}
                    className={cn(
                      "font-label text-[14px] font-medium tracking-[0.08em] uppercase transition-opacity hover:opacity-80",
                      onPaper ? "text-ink" : "text-paper"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            <div className={cn("flex items-center gap-3 md:gap-4", isRTL && "flex-row-reverse")}>
              <LanguageToggle size="sm" tone={onPaper ? "ink" : "paper"} />

              {isCoachingPage ? (
                <PillButton
                  href={IG_DM_URL}
                  label={applyLabel}
                  small
                  className="hidden sm:inline-flex"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ) : (
                <Link to="/" className="btn-primary btn--sm hidden sm:inline-flex">
                  <span className="btn__label">
                    <span>{applyLabel}</span>
                    <span aria-hidden="true">{applyLabel}</span>
                  </span>
                  <span className="btn__arrow" aria-hidden>
                    <ArrowRight style={isRTL ? { transform: "scaleX(-1)" } : undefined} />
                  </span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => (isMenuOpen ? closeMenu() : setIsMenuOpen(true))}
                className={cn(
                  "relative z-[91] font-label text-[11px] uppercase tracking-[0.16em] px-3 py-2 rounded-pill border transition-colors hover:bg-paper hover:text-ink md:hidden",
                  onPaper
                    ? "border-ink/20 text-ink"
                    : "border-paper/40 text-paper bg-ink/45"
                )}
                aria-expanded={isMenuOpen}
                aria-label={isMenuOpen ? closeLabel : menuLabel}
              >
                {isMenuOpen ? closeLabel : menuLabel}
              </button>
            </div>
          </div>
        </div>
      </header>

      {isMenuOpen && (
        <div
          ref={menuRef}
          className="fixed inset-0 z-[85] bg-ink text-paper flex flex-col"
          style={{
            clipPath: prefersReducedMotion()
              ? undefined
              : `circle(0% at ${isRTL ? "top left" : "top right"})`,
          }}
          role="dialog"
          aria-modal="true"
          aria-label={menuLabel}
        >
          <div
            className={cn(
              "flex-1 flex flex-col justify-center px-6 md:px-16 pt-28 pb-12",
              isRTL ? "items-end text-right" : "items-start text-left"
            )}
          >
            <p className="eyebrow text-paper/70 mb-8">
              {language === "en" ? "Navigate" : language === "fr" ? "Navigation" : "القائمة"}
            </p>
            <nav ref={menuLinksRef} className="flex flex-col gap-1 md:gap-2 w-full max-w-3xl">
              {navLinks.map((link, i) => {
                const key = "to" in link ? link.to : link.href;
                const inner = (
                  <span className="overflow-hidden block">
                    <span
                      data-menu-link
                      className="text-display-xl text-paper hover:text-paper/60 transition-colors block py-1"
                    >
                      {link.label}
                    </span>
                  </span>
                );
                if ("to" in link) {
                  return (
                    <Link key={key + i} to={link.to} onClick={() => setIsMenuOpen(false)}>
                      {inner}
                    </Link>
                  );
                }
                return (
                  <button
                    key={key + i}
                    type="button"
                    onClick={() => handleHashClick(link.href)}
                    className={cn("text-start", isRTL && "text-end")}
                  >
                    {inner}
                  </button>
                );
              })}
            </nav>

            <div className="mt-12">
              {isCoachingPage ? (
                <PillButton
                  href={IG_DM_URL}
                  label={applyLabel}
                  onClick={() => setIsMenuOpen(false)}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              ) : (
                <a
                  href={IG_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsMenuOpen(false)}
                  className="btn-secondary"
                >
                  <span className="btn__label">
                    <span>Instagram</span>
                    <span aria-hidden="true">Instagram</span>
                  </span>
                  <span className="btn__arrow" aria-hidden>
                    <ArrowRight style={isRTL ? { transform: "scaleX(-1)" } : undefined} />
                  </span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
