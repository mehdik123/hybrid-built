/**
 * Static shell vs mounted hero: blocks the app bundle to capture the shell, then compares box
 * positions with the fully mounted hero (the entrance tweens are done after 4.5s).
 * Usage: node scripts/qa-shell.mjs [baseUrl]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const rows = [];

for (const lang of ["en", "fr", "ar"]) {
  for (const [w, h, m] of [[1440, 900, false], [1366, 633, false], [390, 844, true], [360, 640, true]]) {
    const out = {};
    for (const mounted of [false, true]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: m, hasTouch: m });
      await ctx.addInitScript((l) => localStorage.setItem("hybrid-built-lang-v2", l), lang);
      const page = await ctx.newPage();
      if (!mounted) await page.route(/\/assets\/index-.*\.js$/, (r) => r.abort());
      await page.goto(BASE, { waitUntil: "load" });
      await page.waitForTimeout(mounted ? 4500 : 1200);
      out[mounted ? "react" : "shell"] = await page.evaluate(() => {
        const r = (s) => {
          const e = document.querySelector("section.hx " + s);
          if (!e) return null;
          const b = e.getBoundingClientRect();
          return { l: b.left, t: b.top, w: b.width, h: b.height };
        };
        return { eyebrow: r(".hx-eyebrow"), h1: r(".hx-h1"), sub: r(".hx-sub"), cta: r(".hx-cta"), frame: r(".hx-frame"), wm: r(".hx-wm-text") };
      });
      await ctx.close();
    }
    const diffs = [];
    for (const k of Object.keys(out.shell)) {
      const a = out.shell[k], b = out.react[k];
      if (!a && !b) continue;
      if (!a || !b) { diffs.push(`${k}:missing`); continue; }
      const d = Math.max(Math.abs(a.l - b.l), Math.abs(a.t - b.t), Math.abs(a.w - b.w), Math.abs(a.h - b.h));
      if (d > 3) diffs.push(`${k}:${d.toFixed(0)}px`);
    }
    rows.push({ lang, vp: `${w}x${h}`, result: diffs.length ? "DIFF " + diffs.join(" ") : "identical (<=3px)" });
  }
}
await browser.close();
console.table(rows);
