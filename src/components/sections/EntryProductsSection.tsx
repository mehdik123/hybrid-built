import { isolateLatin } from "@/lib/bidi";
import { useRef, type RefObject } from "react";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/contexts/AppContext";
import { landing } from "@/content/coachingLanding";
import PillButton from "@/components/PillButton";
import ComingSoonModal from "@/components/ComingSoonModal";
import { useFadeUp } from "@/motion/useFadeUp";
import { useClipReveal } from "@/motion/useClipReveal";
import { useLineReveal } from "@/motion/useLineReveal";
import { IG_DM_URL, SPLIT_FINDER_URL } from "@/lib/constants";
import { openComingSoon } from "@/lib/comingSoon";
import { cn } from "@/lib/utils";

const EntryProductsSection = () => {
  const { language, isRTL } = useLanguage();
  const t = landing.products;
  const headRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const hybridMediaRef = useRef<HTMLDivElement>(null);
  const splitMediaRef = useRef<HTMLDivElement>(null);
  useFadeUp(headRef);
  useLineReveal(titleRef);
  useClipReveal(hybridMediaRef as RefObject<HTMLElement | null>);
  useClipReveal(splitMediaRef as RefObject<HTMLElement | null>);

  const blueprint = t.items.find((i) => i.id === "blueprint")!;
  const split = t.items.find((i) => i.id === "split")!;

  const langChip =
    language === "en"
      ? "English and Darija"
      : language === "fr"
        ? "Anglais et darija"
        : "بالإنجليزية وبالدارجة";

  return (
    <section
      id="products"
      data-nav-theme="light"
      className="surface-paper border-t border-line-light text-ink section-padding px-[clamp(1.25rem,4vw,3.5rem)]"
    >
      <div className="container-tight">
        <div
          ref={headRef}
          className={cn("max-w-4xl mb-8 md:mb-10", isRTL && "mr-0 ml-auto text-right")}
        >
          <p className="eyebrow text-ink/60 mb-3">{t.eyebrow[language]}</p>
          <h2 key={language} ref={titleRef} className="text-display-xl text-ink">{t.title[language]}</h2>
          <p className="text-lead mt-3">{t.lead[language]}</p>
        </div>

        <div
          className={cn(
            "mx-auto grid gap-6 md:grid-cols-2 md:items-stretch max-w-[1100px]",
            isRTL && "md:[direction:rtl]"
          )}
        >
          <article className="flex flex-col h-full">
            <div
              ref={hybridMediaRef}
              className="mx-auto w-full overflow-hidden rounded-[16px] bg-ink max-h-[460px]"
              style={{ aspectRatio: "724 / 1024", maxWidth: "min(100%, calc(460px * 724 / 1024))" }}
            >
              <button
                type="button"
                aria-label={blueprint.title[language]}
                onClick={openComingSoon}
                className="group block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paper"
              >
                <img
                  data-clip-inner
                  src={blueprint.cover}
                  alt=""
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.02]"
                  width={724}
                  height={1024}
                  loading="lazy"
                  decoding="async"
                />
              </button>
            </div>
            <div className={cn("pt-4 flex flex-col flex-1 gap-2.5 relative", isRTL && "text-right")}>
              <h3 className="font-display text-[20px] md:text-[24px] tracking-[0.04em] uppercase text-ink">
                {blueprint.title[language]}
              </h3>
              <div className={cn("flex flex-wrap gap-2", isRTL && "justify-end")}>
                <span className="font-label text-[10px] uppercase tracking-[0.12em] text-ink/80 border border-ink/20 px-2.5 py-1 rounded-pill">
                  {langChip}
                </span>
                <span className="font-label text-[10px] uppercase tracking-[0.12em] text-ink/80 border border-ink/20 px-2.5 py-1 rounded-pill">
                  {blueprint.duration[language]}
                </span>
              </div>
              <p className="font-display text-xl md:text-2xl text-ink flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span>
                  <bdi dir="ltr">240 درهم</bdi>
                  {" / "}
                  <bdi dir="ltr">$24</bdi>
                </span>
                {blueprint.compareAt?.[language] ? (
                  <bdi dir="ltr" className="font-label text-[11px] text-ink/45 line-through">
                    {blueprint.compareAt[language]}
                  </bdi>
                ) : null}
              </p>
              <div className="mt-auto pt-1">
                <button type="button" onClick={openComingSoon} className="btn-secondary">
                  <span className="btn__label">
                    <span>{blueprint.cta[language]}</span>
                    <span aria-hidden="true">{blueprint.cta[language]}</span>
                  </span>
                  <span className="btn__arrow" aria-hidden>
                    <ArrowRight style={isRTL ? { transform: "scaleX(-1)" } : undefined} />
                  </span>
                </button>
              </div>
            </div>
          </article>

          <article className="flex flex-col h-full">
            <div
              ref={splitMediaRef}
              className="mx-auto w-full overflow-hidden rounded-[16px] bg-ink max-h-[460px]"
              style={{ aspectRatio: "864 / 1152", maxWidth: "min(100%, calc(460px * 864 / 1152))" }}
            >
              <a
                href={SPLIT_FINDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={split.title[language]}
                className="group block h-full w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-paper"
              >
                <img
                  data-clip-inner
                  src={split.cover}
                  alt=""
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.02]"
                  width={864}
                  height={1152}
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </div>
            <div className={cn("pt-4 flex flex-col flex-1 gap-2.5 relative", isRTL && "text-right")}>
              <h3 className="font-display text-[20px] md:text-[24px] tracking-[0.04em] uppercase text-ink">
                {split.title[language]}
              </h3>
              <div className={cn("flex flex-wrap gap-2", isRTL && "justify-end")}>
                <span className="font-label text-[10px] uppercase tracking-[0.12em] text-ink bg-ink/5 border border-ink/20 px-2.5 py-1 rounded-pill">
                  {split.tag[language]}
                </span>
              </div>
              <div className="mt-auto pt-1">
                <PillButton
                  href={SPLIT_FINDER_URL}
                  label={split.cta[language]}
                  variant="secondary"
                  target="_blank"
                  rel="noopener noreferrer"
                />
              </div>
            </div>
          </article>
        </div>

        <div className="mt-12 flex justify-center pb-2">
          <PillButton
            href={IG_DM_URL}
            label={
              language === "en"
                ? "Questions? DM me"
                : language === "fr"
                  ? "Des questions? DM moi"
                  : isolateLatin("أسئلة؟ صيفط ليا DM")
            }
            variant="secondary"
            target="_blank"
            rel="noopener noreferrer"
          />
        </div>
      </div>
      <ComingSoonModal />
    </section>
  );
};

export default EntryProductsSection;
