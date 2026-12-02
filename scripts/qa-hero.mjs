/**
 * Hero layout QA (Round 9): headline frames the video.
 * Checks: no overlaps between header / eyebrow / h1 / sub / CTA, headline lines, wordmark centred on the frame's
 * bottom edge, wordmark fits viewport width, frame fills the rest, no horizontal scroll.
 * Usage: node scripts/qa-hero.mjs [baseUrl] [outDir] [langs=en,fr,ar]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const OUT = process.argv[3] || "qa-shots";
const LANGS = (process.argv[4] || "en,fr,ar").split(",");
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  [1707, 721, false],
  [1440, 900, false],
  [1366, 633, false],
  [1024, 768, false],
  [390, 844, true],
  [360, 640, true],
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
    await page.goto(BASE, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(3200);
    const res = await page.evaluate(() => {
      const hero = document.querySelector("section.hx");
      const box = (sel) => {
        const el = hero.querySelector(sel);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return null;
        return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
      };
      const hdr = document.querySelector(".site-header")?.getBoundingClientRect();
      const header = hdr ? { l: hdr.left, t: hdr.top, r: hdr.right, b: hdr.bottom } : null;
      const boxes = {
        header,
        eyebrow: box(".hx-eyebrow"),
        h1: box(".hx-h1"),
        sub: box(".hx-sub"),
        cta: box(".hx-cta"),
      };
      const hit = (a, b) => a && b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
      const names = Object.keys(boxes);
      const overlaps = [];
      for (let i = 0; i < names.length; i++)
        for (let j = i + 1; j < names.length; j++)
          if (hit(boxes[names[i]], boxes[names[j]])) overlaps.push(`${names[i]}x${names[j]}`);
      const frame = box(".hx-frame");
      const wm = box(".hx-wm-text");
      const h1el = hero.querySelector(".hx-h1");
      const lh = parseFloat(getComputedStyle(h1el).lineHeight);
      const h1Lines = Math.round(boxes.h1.h / lh);
      const sub = hero.querySelector(".hx-sub");
      const subLh = parseFloat(getComputedStyle(sub).lineHeight);
      const subLines = boxes.sub ? Math.round(boxes.sub.h / subLh) : 0;
      const wmMid = wm ? (wm.t + wm.b) / 2 : 0;
      return {
        overlaps: overlaps.join(",") || "none",
        heroH: Math.round(hero.getBoundingClientRect().height),
        vh: innerHeight,
        h1Px: Math.round(parseFloat(getComputedStyle(h1el).fontSize)),
        h1Lines,
        subLines,
        ctaW: boxes.cta ? Math.round(boxes.cta.w) : 0,
        frameH: frame ? Math.round(frame.h) : 0,
        frameW: frame ? Math.round(frame.w) : 0,
        ratio: frame ? +(frame.w / frame.h).toFixed(3) : 0,
        frameInView: frame ? frame.t >= 0 && frame.b <= innerHeight + 140 : null,
        textVsFrame: boxes.h1 && frame ? (boxes.h1.r > frame.l + 1 && boxes.h1.l < frame.r - 1 && boxes.h1.b > frame.t && boxes.h1.t < frame.b ? "OVERLAP" : "ok") : null,
        frameBottom: frame ? Math.round(frame.b) : 0,
        wmMidOffset: wm && frame ? Math.round(wmMid - frame.b) : null,
        wmFits: wm ? wm.l >= -1 && wm.r <= innerWidth + 1 : null,
        wmWidth: wm ? Math.round(wm.w) : 0,
        hScroll: document.documentElement.scrollWidth > innerWidth + 1,
        ctaToVideoGap: boxes.cta && frame ? Math.round(frame.t - boxes.cta.b) : null,
      };
    });
    rows.push({ lang, vp: `${w}x${h}`, ...res });
    await page.screenshot({ path: `${OUT}/hero-${lang}-${w}x${h}.png` });
    await ctx.close();
  }
}
await browser.close();
console.table(rows);
