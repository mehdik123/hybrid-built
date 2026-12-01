/**
 * Testimonial pinned stage QA: card → full → card, play/pause states, hero paused, bottom bar hidden.
 * Usage: node scripts/qa-testimonial.mjs [baseUrl] [outDir]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const OUT = process.argv[3] || "qa-shots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const rows = [];
for (const [w, h, mobile] of [
  [1440, 900, false],
  [390, 844, true],
]) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  });
  await ctx.addInitScript(() => localStorage.setItem("hybrid-built-lang-v2", "en"));
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE, { waitUntil: "networkidle", timeout: 120000 });
  await page.evaluate(() => window.scrollTo(0, 800));
  await page.waitForSelector("#video-testimonial video", { timeout: 30000 });
  await page.waitForTimeout(1500);

  const pinTop = await page.evaluate(() => {
    const s = document.querySelector("#video-testimonial");
    return s.getBoundingClientRect().top + window.scrollY;
  });
  for (const frac of [0, 0.1, 0.5, 0.95, 1.2]) {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(pinTop + frac * 1.5 * h));
    await page.waitForTimeout(2200);
    const s = await page.evaluate(() => {
      const v = document.querySelector("#video-testimonial video");
      const wrap = v.parentElement;
      const m = new DOMMatrix(getComputedStyle(wrap).transform);
      const hero = document.querySelector("main section video");
      const bar = document.querySelector(".fixed.inset-x-0.bottom-0.z-50");
      const r = wrap.getBoundingClientRect();
      return {
        scale: Math.round(m.a * 100) / 100,
        wrapTop: Math.round(r.top),
        wrapH: Math.round(r.height),
        playing: !v.paused,
        muted: v.muted,
        readyState: v.readyState,
        heroPaused: hero ? hero.paused : null,
        bottomBarOpacity: bar ? getComputedStyle(bar).opacity : "n/a",
      };
    });
    await page.screenshot({ path: `${OUT}/story-${w}-${String(frac).replace(".", "_")}.png` });
    rows.push({ vp: `${w}x${h}`, pinProgress: frac, ...s, errors: errors.length });
  }
  await ctx.close();
}
await browser.close();
console.table(rows);
