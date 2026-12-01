/**
 * Hero layout QA: no overlaps between headline / sub / CTA row / quiz / header at key viewports.
 * Usage: node scripts/qa-hero.mjs [baseUrl] [outDir] [langs=en,ar]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const OUT = process.argv[3] || "qa-shots";
const LANGS = (process.argv[4] || "en,fr,ar").split(",");
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  [1920, 1080, false],
  [1707, 791, false],
  [1440, 900, false],
  [1366, 633, false],
  [1024, 768, false],
  [360, 640, true],
  [390, 844, true],
  [430, 932, true],
];

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const rows = [];
for (const lang of LANGS) {
  for (const [w, h, mobile] of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: w, height: h },
      isMobile: mobile,
      hasTouch: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    });
    await ctx.addInitScript((l) => localStorage.setItem("hybrid-built-lang-v2", l), lang);
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 120000 });
    await page.waitForTimeout(1800);
    const res = await page.evaluate(() => {
      const hero = document.querySelector("main section");
      const pick = (sel) => {
        const el = hero.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { l: r.left, t: r.top, r: r.right, b: r.bottom };
      };
      const h1 = pick("h1");
      const sub = pick(".hero-sub");
      const quiz = pick(".hero-quiz") || pick("[class*='w-[380px]']");
      const cta = pick("a.btn-pill");
      const headerEl = document.querySelector(".site-header");
      const hr = headerEl?.getBoundingClientRect();
      const header = hr ? { l: hr.left, t: hr.top, r: hr.right, b: hr.bottom } : null;
      const frame = hero.firstElementChild.getBoundingClientRect();
      const boxes = { h1, sub, cta, quiz, header };
      const hit = (a, b) => a && b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
      const names = Object.keys(boxes);
      const overlaps = [];
      for (let i = 0; i < names.length; i++)
        for (let j = i + 1; j < names.length; j++)
          if (hit(boxes[names[i]], boxes[names[j]])) overlaps.push(`${names[i]}×${names[j]}`);
      const outside = ["h1", "sub", "cta", "quiz"].filter(
        (k) => boxes[k] && (boxes[k].b > frame.bottom + 1 || boxes[k].r > frame.right + 1 || boxes[k].l < frame.left - 1)
      );
      const subLines = (() => {
        const el = hero.querySelector(".hero-sub");
        if (!el) return 0;
        const lh = parseFloat(getComputedStyle(el).lineHeight);
        return Math.round(el.getBoundingClientRect().height / lh);
      })();
      const h1Lines = (() => {
        const el = hero.querySelector("h1");
        const lh = parseFloat(getComputedStyle(el).lineHeight);
        return Math.round(el.getBoundingClientRect().height / lh);
      })();
      return {
        overlaps: overlaps.join(",") || "none",
        outside: outside.join(",") || "none",
        h1Px: Math.round(parseFloat(getComputedStyle(hero.querySelector("h1")).fontSize)),
        h1Lines,
        subLines,
        h1Bottom: h1 ? Math.round(frame.bottom - h1.b) : null,
        wordmark: !!Array.from(document.querySelectorAll("p")).find((p) => p.textContent.trim() === "UNBREAKABLES"),
      };
    });
    rows.push({ lang, vp: `${w}x${h}`, ...res });
    await page.screenshot({ path: `${OUT}/hero-${lang}-${w}x${h}.png` });
    await ctx.close();
  }
}
await browser.close();
console.table(rows);
