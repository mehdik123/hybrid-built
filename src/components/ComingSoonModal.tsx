import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { isolateLatin } from "@/lib/bidi";
import { COMING_SOON_EVENT } from "@/lib/comingSoon";
import { useLanguage } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";

const copy = {
  eyebrow: { en: "Hybrid Athlete Blueprint", ar: "HYBRID ATHLETE BLUEPRINT", fr: "Hybrid Athlete Blueprint" },
  title: { en: "Get ready.", ar: "تجهّز.", fr: "Prépare-toi." },
  accent: { en: "It's coming soon.", ar: "راه جاي قريب.", fr: "Ça arrive bientôt." },
  body: {
    en: "The Hybrid Athlete Blueprint is almost ready.",
    ar: "الـ Hybrid Athlete Blueprint تقريبا واجد.",
    fr: "Le Hybrid Athlete Blueprint est presque prêt.",
  },
  close: { en: "Close", ar: "سد", fr: "Fermer" },
} as const;

const ComingSoonModal = () => {
  const { language, isRTL } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(COMING_SOON_EVENT, show);
    return () => window.removeEventListener(COMING_SOON_EVENT, show);
  }, []);

  useEffect(() => {
    const state = location.state as { comingSoon?: boolean } | null;
    if (!state?.comingSoon) return;
    setOpen(true);
    navigate(`${location.pathname}${location.hash}`, { replace: true, state: null });
  }, [location, navigate]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const title = copy.title[language];
  const accent = copy.accent[language];

  return createPortal(
    <>
      <button
        type="button"
        className="fixed inset-0 z-[120] border-0 p-0"
        style={{ background: "rgba(10, 10, 10, 0.9)" }}
        aria-label={copy.close[language]}
        onClick={() => setOpen(false)}
      />
      <div className="fixed inset-0 flex items-center justify-center z-[121] p-4 pointer-events-none">
        <div
          className={cn(
            "relative bg-[#111] border border-white/[0.1] p-8 md:p-10 max-w-md w-full pointer-events-auto rounded-media text-paper",
            "animate-in fade-in zoom-in-95 duration-300",
            isRTL && "text-right"
          )}
          role="dialog"
          aria-modal="true"
          aria-labelledby="coming-soon-title"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className={cn(
              "absolute top-4 h-10 w-10 flex items-center justify-center text-paper/60 hover:text-paper",
              isRTL ? "left-4" : "right-4"
            )}
            aria-label={copy.close[language]}
          >
            <X className="h-4 w-4" />
          </button>

          <p className="eyebrow text-paper/60 mb-5 pe-8">{copy.eyebrow[language]}</p>
          <h2 id="coming-soon-title" className="font-display text-3xl md:text-4xl uppercase tracking-tight text-paper mb-3">
            {language === "ar" ? isolateLatin(title) : title}{" "}
            <span className="text-red-br">{language === "ar" ? isolateLatin(accent) : accent}</span>
          </h2>
          <p className="text-muted-foreground mb-8 font-editorial text-sm leading-relaxed">
            {language === "ar" ? isolateLatin(copy.body.ar) : copy.body[language]}
          </p>
          <button type="button" className="btn-primary w-full justify-center" onClick={() => setOpen(false)}>
            <span className="btn__label">
              <span>{copy.close[language]}</span>
              <span aria-hidden="true">{copy.close[language]}</span>
            </span>
          </button>
        </div>
      </div>
    </>,
    document.body
  );
};

export default ComingSoonModal;
