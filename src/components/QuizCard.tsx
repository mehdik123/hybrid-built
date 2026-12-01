import { useEffect, useRef } from "react";
import { useLanguage } from "@/contexts/AppContext";
import { useQuiz } from "@/contexts/QuizContext";
import { quizCopy, quizSteps } from "@/content/quiz";
import { IG_DM_URL, IG_PROFILE_URL } from "@/lib/constants";
import PillButton from "@/components/PillButton";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type QuizCardProps = {
  className?: string;
  compact?: boolean;
  /** Short line rendered inside the card, above the step label. */
  helper?: string;
};

const QuizCard = ({ className, compact, helper }: QuizCardProps) => {
  const { language, isRTL } = useLanguage();
  const { step, answers, done, setAnswer, next, summaryParams } = useQuiz();
  const panelRef = useRef<HTMLDivElement>(null);
  const progress = done ? 100 : ((Math.min(step, quizSteps.length - 1) + 1) / quizSteps.length) * 100;
  const current = quizSteps[Math.min(step, quizSteps.length - 1)];
  const selected = current ? answers[current.id] : undefined;

  useEffect(() => {
    const el = panelRef.current;
    if (!el || prefersReducedMotion()) return;
    gsap.fromTo(
      el,
      { yPercent: 20, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.45, ease: "power3.out" }
    );
  }, [step, done]);

  const applyHref = `${IG_DM_URL}${summaryParams ? `%0A${encodeURIComponent(summaryParams)}` : ""}`;
  const readyHref = `${IG_PROFILE_URL}`;

  return (
    <div
      className={cn(
        "rounded-media bg-[rgba(10,10,10,0.82)] text-paper border border-paper/10",
        compact ? "p-4 max-w-full" : "p-5 md:p-6 max-w-[420px] w-full",
        className
      )}
      dir={isRTL ? "rtl" : "ltr"}
    >
      {helper ? (
        <p className="font-label text-[13px] font-medium text-paper/85 tracking-[0.02em] mb-3">{helper}</p>
      ) : null}
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="font-label text-[11px] uppercase tracking-[0.14em] text-crimson-ui">
          {done
            ? quizCopy.summaryTitle[language]
            : quizCopy.stepLabel[language](Math.min(step, 3) + 1)}
        </p>
        <div className="h-[3px] flex-1 max-w-[140px] rounded-full bg-paper/10 overflow-hidden">
          <div
            className="h-full bg-crimson-ui rounded-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="overflow-hidden min-h-[160px]">
        <div ref={panelRef}>
          {done ? (
            <div className="space-y-4">
              <ul className="space-y-2 text-body-s text-paper/80">
                {quizSteps.map((q) => {
                  const idx = answers[q.id];
                  if (idx == null) return null;
                  return (
                    <li key={q.id} className="flex justify-between gap-3 border-b border-paper/10 pb-2">
                      <span className="text-paper/45">{q.question[language]}</span>
                      <span className="text-paper shrink-0">{q.options[idx][language]}</span>
                    </li>
                  );
                })}
              </ul>
              <div className={cn("flex flex-col gap-2 sm:flex-row", isRTL && "sm:flex-row-reverse")}>
                <PillButton
                  href={applyHref}
                  label={quizCopy.apply[language]}
                  variant="glass"
                  className="!py-3 !px-4 !text-[11px] justify-center"
                  target="_blank"
                  rel="noopener noreferrer"
                />
                <a
                  href={readyHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill btn-pill--paper !py-3 !px-4 !text-[11px] justify-center"
                >
                  <span className="btn-pill__label">
                    <span>{quizCopy.messageReady[language]}</span>
                    <span>{quizCopy.messageReady[language]}</span>
                  </span>
                </a>
              </div>
            </div>
          ) : (
            <>
              <h3 className="text-display-m text-paper mb-4 normal-case tracking-normal">
                {current.question[language]}
              </h3>
              <label className="sr-only" htmlFor={`quiz-${current.id}`}>
                {quizCopy.choose[language]}
              </label>
              <select
                id={`quiz-${current.id}`}
                className="w-full appearance-none rounded-pill border border-paper/25 bg-ink-2 px-4 py-3 font-label text-[12px] uppercase tracking-[0.08em] text-paper mb-4"
                value={selected ?? ""}
                onChange={(e) => setAnswer(step, Number(e.target.value))}
              >
                <option value="" disabled>
                  {quizCopy.choose[language]}
                </option>
                {current.options.map((opt, i) => (
                  <option key={i} value={i}>
                    {opt[language]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={selected == null}
                onClick={next}
                className="btn-pill btn-pill--glass !py-3 !px-5 disabled:opacity-40"
              >
                <span className="btn-pill__label">
                  <span>{quizCopy.next[language]}</span>
                  <span>{quizCopy.next[language]}</span>
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuizCard;
