import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { translations } from "@/lib/translations";
import { Button } from "@/components/ui/button";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";

const LanguageSelectorModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { setLanguage, language } = useLanguage();
  const t = translations.languageModal;

  useEffect(() => {
    const savedLang = localStorage.getItem("hybrid-built-lang-v2");
    if (!savedLang) {
      const timer = setTimeout(() => setIsOpen(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleSelect = (lang: "en" | "ar" | "fr") => {
    setLanguage(lang);
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-ink/90 z-[100]" aria-hidden />
      <div className="fixed inset-0 flex items-center justify-center z-[101] p-4 pointer-events-none">
        <div
          className={cn(
            "bg-[#111] border border-white/[0.1] p-8 md:p-10 max-w-md w-full pointer-events-auto rounded-media",
            "animate-in fade-in zoom-in-95 duration-300"
          )}
          role="dialog"
          aria-modal="true"
          aria-label={t.title1[language]}
        >
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-12 h-12 border border-red-br/30 mb-6">
              <Globe className="w-5 h-5 text-red-br" />
            </div>

            <h2 className="font-display text-3xl md:text-4xl uppercase tracking-tight mb-3">
              {t.title1[language]} <span className="text-red-br">{t.title2[language]}</span>
            </h2>
            <p className="text-muted-foreground mb-8 font-editorial text-sm">{t.subtitle[language]}</p>

            <div className="grid grid-cols-1 gap-3">
              <Button className="btn-primary-cta w-full" onClick={() => handleSelect("ar")}>
                العربية / {"\u2066Darija\u2069"}
              </Button>
              <Button
                variant="outline"
                className="w-full border-white/15 text-foreground hover:border-red-br hover:text-red-br font-editorial py-6 bg-transparent rounded-md"
                onClick={() => handleSelect("fr")}
              >
                Français
              </Button>
              <Button
                variant="outline"
                className="w-full border-white/15 text-foreground hover:border-red-br hover:text-red-br font-editorial py-6 bg-transparent rounded-md"
                onClick={() => handleSelect("en")}
              >
                English
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default LanguageSelectorModal;
