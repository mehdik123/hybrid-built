import { useLanguage } from "@/contexts/AppContext";
import { translations } from "@/lib/translations";
import type { Language } from "@/lib/translations";
import { cn } from "@/lib/utils";

const LANGUAGES: { code: Language; short: string; aria: string }[] = [
  { code: "ar", short: "AR", aria: "العربية" },
  { code: "fr", short: "FR", aria: "Français" },
  { code: "en", short: "EN", aria: "English" },
];

interface LanguageToggleProps {
  scope?: string;
  className?: string;
  size?: "sm" | "md";
  /** paper = light text on dark; ink = dark text on paper nav */
  tone?: "paper" | "ink";
}

const LanguageToggle = ({
  className = "",
  size = "md",
  tone = "paper",
}: LanguageToggleProps) => {
  const { language, setLanguage, isRTL } = useLanguage();
  const gap = size === "sm" ? "gap-2.5" : "gap-3.5";
  const text = size === "sm" ? "text-[10px]" : "text-[11px]";

  return (
    <div
      className={cn(
        "inline-flex items-center",
        gap,
        className,
        isRTL && "flex-row-reverse"
      )}
      role="group"
      aria-label={translations.ui.languageLabel[language]}
    >
      {LANGUAGES.map((lang) => {
        const active = language === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => setLanguage(lang.code)}
            aria-label={lang.aria}
            aria-pressed={active}
            className={cn(
              "font-label uppercase tracking-[0.16em] transition-colors touch-target py-1",
              text,
              tone === "ink"
                ? active
                  ? "text-ink"
                  : "text-ink/35 hover:text-ink/70"
                : active
                  ? "text-paper"
                  : "text-paper/40 hover:text-paper/75"
            )}
          >
            {lang.short}
          </button>
        );
      })}
    </div>
  );
};

export default LanguageToggle;
