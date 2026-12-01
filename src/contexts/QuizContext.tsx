import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { QUIZ_STORAGE_KEY, quizSteps } from "@/content/quiz";

type QuizAnswers = Record<string, number>;

type QuizContextValue = {
  step: number;
  answers: QuizAnswers;
  done: boolean;
  setAnswer: (stepIndex: number, optionIndex: number) => void;
  next: () => void;
  reset: () => void;
  summaryParams: string;
};

const QuizContext = createContext<QuizContextValue | null>(null);

const readStored = (): { answers: QuizAnswers; done: boolean } => {
  try {
    const raw = sessionStorage.getItem(QUIZ_STORAGE_KEY);
    if (!raw) return { answers: {}, done: false };
    const parsed = JSON.parse(raw) as { answers?: QuizAnswers; done?: boolean };
    return {
      answers: parsed.answers ?? {},
      done: Boolean(parsed.done),
    };
  } catch {
    return { answers: {}, done: false };
  }
};

export const QuizProvider = ({ children }: { children: ReactNode }) => {
  const stored = typeof window !== "undefined" ? readStored() : { answers: {}, done: false };
  const [answers, setAnswers] = useState<QuizAnswers>(stored.answers);
  const [step, setStep] = useState(() =>
    stored.done ? quizSteps.length : Object.keys(stored.answers).length
  );
  const [done, setDone] = useState(stored.done);

  const persist = useCallback((nextAnswers: QuizAnswers, nextDone: boolean) => {
    sessionStorage.setItem(
      QUIZ_STORAGE_KEY,
      JSON.stringify({ answers: nextAnswers, done: nextDone })
    );
  }, []);

  const setAnswer = useCallback(
    (stepIndex: number, optionIndex: number) => {
      const id = quizSteps[stepIndex]?.id;
      if (!id) return;
      setAnswers((prev) => {
        const next = { ...prev, [id]: optionIndex };
        persist(next, false);
        return next;
      });
    },
    [persist]
  );

  const next = useCallback(() => {
    setAnswers((currentAnswers) => {
      setStep((s) => {
        if (s >= quizSteps.length - 1) {
          setDone(true);
          persist(currentAnswers, true);
          return quizSteps.length;
        }
        return s + 1;
      });
      return currentAnswers;
    });
  }, [persist]);

  const reset = useCallback(() => {
    setAnswers({});
    setStep(0);
    setDone(false);
    sessionStorage.removeItem(QUIZ_STORAGE_KEY);
  }, []);

  const summaryParams = useMemo(() => {
    const params = new URLSearchParams();
    quizSteps.forEach((q) => {
      const idx = answers[q.id];
      if (idx == null) return;
      params.set(q.id, q.options[idx]?.en ?? String(idx));
    });
    return params.toString();
  }, [answers]);

  const value = useMemo(
    () => ({ step, answers, done, setAnswer, next, reset, summaryParams }),
    [step, answers, done, setAnswer, next, reset, summaryParams]
  );

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
};

export const useQuiz = () => {
  const ctx = useContext(QuizContext);
  if (!ctx) throw new Error("useQuiz must be used within QuizProvider");
  return ctx;
};
