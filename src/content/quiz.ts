import type { Localized } from "@/content/coachingLanding";

export type QuizStep = {
  id: string;
  question: Localized;
  options: Localized[];
};

export const quizCopy = {
  stepLabel: {
    en: (n: number) => `Step ${n}/4`,
    fr: (n: number) => `Étape ${n}/4`,
    ar: (n: number) => `الخطوة ${n}/4`,
  },
  choose: {
    en: "Choose one",
    ar: "اختار واحد",
    fr: "Choisis une option",
  } as Localized,
  next: { en: "Next", ar: "التالي", fr: "Suivant" } as Localized,
  apply: {
    en: "Apply for coaching",
    ar: "بدا معايا",
    fr: "Postuler au coaching",
  } as Localized,
  messageReady: {
    en: "Message READY on Instagram",
    ar: "صيفط READY فـ Instagram",
    fr: "Envoie READY sur Instagram",
  } as Localized,
  underCard: {
    en: "Check in 1 minute if coaching fits your goals",
    ar: "فـ دقيقة تشوف واش الـ coaching مناسب ليك",
    fr: "En 1 minute, vois si le coaching te convient",
  } as Localized,
  openRow: {
    en: "Check if coaching fits you (1 min)",
    ar: "شوف واش الـ coaching مناسب ليك (دقيقة)",
    fr: "Vois si le coaching te convient (1 min)",
  } as Localized,
  summaryTitle: {
    en: "Your answers",
    ar: "أجوبتك",
    fr: "Tes réponses",
  } as Localized,
  socialProof: {
    en: "534K on Instagram",
    ar: "534K فـ Instagram",
    fr: "534K sur Instagram",
  } as Localized,
} as const;

export const quizSteps: QuizStep[] = [
  {
    id: "goal",
    question: {
      en: "What's your main goal right now?",
      ar: "شنو هو الهدف الرئيسي ديالك دابا؟",
      fr: "Quel est ton objectif principal en ce moment?",
    },
    options: [
      {
        en: "Build muscle",
        ar: "نبني العضلات",
        fr: "Prendre du muscle",
      },
      {
        en: "Lose fat and get lean",
        ar: "ننقص الدهون ونولي lean",
        fr: "Perdre du gras et secher",
      },
      {
        en: "Get stronger and more athletic",
        ar: "نولي أقوى وأكثر athletic",
        fr: "Devenir plus fort et plus athletique",
      },
      {
        en: "Come back after years off",
        ar: "نرجع بعد سنين بلا تدريب",
        fr: "Revenir apres des annees d arret",
      },
    ],
  },
  {
    id: "days",
    question: {
      en: "How many days a week can you train?",
      ar: "شحال من نهار فالسيمانة تقدر تتمرن؟",
      fr: "Combien de jours par semaine peux-tu t entrainer?",
    },
    options: [
      { en: "2", ar: "2", fr: "2" },
      { en: "3", ar: "3", fr: "3" },
      { en: "4", ar: "4", fr: "4" },
      { en: "5+", ar: "5+", fr: "5+" },
    ],
  },
  {
    id: "blocker",
    question: {
      en: "What usually stops you?",
      ar: "شنو اللي كايوقفك عادة؟",
      fr: "Qu est-ce qui te freine le plus souvent?",
    },
    options: [
      { en: "Time", ar: "الوقت", fr: "Le temps" },
      { en: "Not knowing what to do", ar: "ما عارفش شنو ندير", fr: "Ne pas savoir quoi faire" },
      { en: "Food", ar: "الماكلة", fr: "L alimentation" },
      { en: "Motivation", ar: "التحفيز", fr: "La motivation" },
    ],
  },
  {
    id: "place",
    question: {
      en: "Where do you train?",
      ar: "فين كتدرب؟",
      fr: "Ou t entraines-tu?",
    },
    options: [
      { en: "Gym", ar: "الجيم", fr: "Salle" },
      { en: "Home", ar: "الدار", fr: "Maison" },
      { en: "Both", ar: "الاثنين", fr: "Les deux" },
    ],
  },
];

export const QUIZ_STORAGE_KEY = "mehdi-coaching-quiz-v1";
