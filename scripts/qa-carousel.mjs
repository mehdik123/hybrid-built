/**
 * Carousel QA: drift direction/speed, centre zoom and counter across viewports + languages.
 * Usage: node scripts/qa-carousel.mjs [baseUrl] [outDir]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const OUT = process.argv[3] || "qa-shots";
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { w: 1707, h: 791, mobile: false },
  { w: 1366, h: 633, mobile: false },
  { w: 390, h: 844, mobile: true },
];
const LANGS = ["en", "fr", "ar"];

const browser = await chromium.launch({ channel: "chrome", headless: true }).catch(() => chromium.launch());
const rows = [];

for (const vp of VIEWPORTS) {
  for (const lang of LANGS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.w, height: vp.h },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
      deviceScaleFactor: vp.mobile ? 2 : 1,
    });
    await ctx.addInitScript((l) => localStorage.setItem("hybrid-built-lang-v2", l), lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(BASE, { waitUntil: "networkidle", timeout: 120000 });
    await page.evaluate(() => window.scrollTo(0, 600));
    await page.waitForSelector("#proof [data-card]", { timeout: 30000 });
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const el = document.querySelector("#proof");
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40);
    });
    await page.waitForTimeout(2500);
    const read = () =>
      page.evaluate(() => {
        const track = document.querySelector("#proof [data-card]")?.parentElement;
        const m = track && getComputedStyle(track).transform;
        const x = m && m !== "none" ? new DOMMatrix(m).m41 : 0;
        const cards = [...document.querySelectorAll("#proof [data-card]")];
        const scales = cards.map((c) => {
          const t = getComputedStyle(c).transform;
          return t && t !== "none" ? new DOMMatrix(t).a : 1;
        });
        const counter = document.querySelector("#proof .tabular-nums")?.textContent;
        const vw = innerWidth;
        const visible = cards.filter((c) => {
          const r = c.getBoundingClientRect();
          return r.right > 0 && r.left < vw;
        }).length;
        return { x, maxScale: Math.max(...scales), counter, visible, docW: document.documentElement.scrollWidth };
      });
    const a = await read();
    await page.waitForTimeout(5000);
    const b = await read();
    let dx = b.x - a.x;
    await page.screenshot({ path: `${OUT}/carousel-${vp.w}-${lang}.png` });
    rows.push({
      vp: `${vp.w}x${vp.h}`,
      lang,
      pxPerSec: Math.round((dx / 5) * 10) / 10,
      direction: dx > 0 ? "L→R" : dx < 0 ? "R→L" : "still",
      maxScale: Math.round(b.maxScale * 1000) / 1000,
      counter: b.counter,
      visibleCards: b.visible,
      horizontalOverflow: b.docW > vp.w,
      errors: errors.length,
    });
    await ctx.close();
  }
}
await browser.close();
console.table(rows);
