import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    screens: {
      xs: "480px",
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1440px",
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "sans-serif"],
        display: ["var(--font-display)", "ui-sans-serif", "sans-serif"],
        "display-ar": ["var(--font-display-ar)", "ui-sans-serif", "sans-serif"],
        body: ["var(--font-body)", "ui-sans-serif", "sans-serif"],
        "body-ar": ["var(--font-body-ar)", "ui-sans-serif", "sans-serif"],
        label: ["var(--font-label)", "ui-sans-serif", "sans-serif"],
        editorial: ["var(--font-body)", "ui-sans-serif", "sans-serif"],
        impact: ["var(--font-display)", "ui-sans-serif", "sans-serif"],
      },
      fontSize: {
        "display-xl": ["var(--text-display-xl)", { lineHeight: "var(--lh-display-xl)", letterSpacing: "var(--ls-display-xl)" }],
        "display-l": ["var(--text-display-l)", { lineHeight: "var(--lh-display-l)" }],
        "display-m": ["var(--text-display-m)", { lineHeight: "var(--lh-display-m)", letterSpacing: "var(--ls-display-m)" }],
        marquee: ["var(--text-marquee)", { lineHeight: "var(--lh-marquee)" }],
        "body-l": ["var(--text-body-l)", { lineHeight: "var(--lh-body-l)" }],
        "body-s": ["var(--text-body-s)", { lineHeight: "var(--lh-body-s)" }],
        eyebrow: ["var(--text-eyebrow)", { lineHeight: "1", letterSpacing: "var(--ls-eyebrow)" }],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        ink: "var(--ink)",
        "ink-2": "var(--ink-2)",
        paper: "var(--paper)",
        crimson: "var(--crimson)",
        "crimson-ui": "var(--crimson-dark-ui)",
        "footer-ink": "var(--footer-ink)",
        "line-light": "var(--line-light)",
        "line-dark": "var(--line-dark)",
        "red-br": "var(--red-br)",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      maxWidth: {
        content: "var(--content-max)",
        "text-col": "var(--text-col-max)",
      },
      spacing: {
        "section-y": "var(--section-pad-y)",
        inset: "var(--inset-frame)",
        "inset-mobile": "var(--inset-frame-mobile)",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        media: "var(--radius-media)",
        pill: "var(--radius-pill)",
      },
      transitionTimingFunction: {
        expo: "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(30px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "motif-spin": {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in-up": "fade-in-up 0.6s ease-out forwards",
        "fade-in": "fade-in 0.6s ease-out forwards",
        "motif-spin": "motif-spin 20s linear infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
